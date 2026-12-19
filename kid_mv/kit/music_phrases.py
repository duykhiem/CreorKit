"""Find candidate sung spans for untimed TXT before word-level alignment.

Use the same 10 ms spectral envelope as the word tracker. The input text is
authoritative. Instrumental and vocal sounds in a mix can look alike, so these
boundaries remain proposals. Never run this step over LRC or authored rows.
"""
from itertools import accumulate
from statistics import median


def _regions(energy, period, line_count):
    import numpy as np
    from scipy.ndimage import gaussian_filter1d

    levels = gaussian_filter1d(energy, 3)
    threshold = max(float(np.percentile(levels, 90)) * .5, .04 * float(levels.max()), 1e-5)
    active = np.flatnonzero(levels >= threshold)
    if not len(active):
        return [], levels, threshold
    # A brief isolated attack is often a drum or a sound effect. Keep short
    # lines if they are the only evidence, e.g. a sparse nursery rhyme.
    groups = np.split(active, np.flatnonzero(np.diff(active) > 125*period)+1)
    spans = [(int(g[0]), int(g[-1])+1) for g in groups if len(g) >= 8]
    sustained = [(a,b) for a,b in spans if b-a >= 200*period]
    if sustained and sum(b-a for a,b in sustained) >= .5*sum(b-a for a,b in spans):
        spans = sustained
    merged = []
    for a,b in spans:
        if merged and a-merged[-1][1] < 250*period:
            merged[-1] = (merged[-1][0], b)
        else:
            merged.append((a,b))
    # If there are fewer lyric lines than runs, keep the longest pauses.
    if len(merged)>line_count:
        gaps = sorted(range(1,len(merged)),key=lambda i:merged[i][0]-merged[i-1][1],reverse=True)
        cuts = [0,*sorted(gaps[:line_count-1]),len(merged)]
        merged = [(merged[i][0],merged[j-1][1]) for i,j in zip(cuts,cuts[1:])]
    return merged, levels, threshold


def _boundaries(group, a, b, period, levels, threshold, flux, beats):
    import numpy as np
    count = len(group)
    lengths = [len(row["text"].split()) for row in group]
    duration = (b-a)/100
    beats_per_line = duration/(count*period)
    meter = min((1,2,3,4,6,8,12,16), key=lambda n:abs(n-beats_per_line))
    # Similar lines in a regular verse often last one bar despite different
    # syllable counts. Do not carry a beat approximation across a long drift.
    regular = (count>=3 and abs(duration-count*meter*period)<period*1.15
               and max(lengths)<=3.5*min(lengths))
    if regular:
        stride = meter*period
        first = max(a/100-.12, min(a/100+.45*period, b/100+.52*period-count*stride))
        if beats:
            origin = min(beats,key=lambda t:abs(first-t))
            step = period/2
            first = origin+round((first-origin)/step)*step-.04
        ideals = [first+i*stride for i in range(count)]
    else:
        weights = [n**.65 for n in lengths]
        ideals = [a/100+v*duration/sum(weights) for v in accumulate([0]+weights[:-1])]
    starts = []
    for i,ideal in enumerate(ideals):
        # Seek the attack after a quiet patch. Avoid a late cut inside a word
        # when the backing track sustains over the line break.
        next_start = ideals[i+1] if i+1<count else b/100
        radius = min(.62*period, (next_start-ideal)*.28)
        j = max(0,round((ideal-.04)*100))
        limit = min(len(levels)-1,round((ideal+radius)*100))
        at = ideal-.015
        if limit>j:
            idx = np.arange(j,limit)
            rise = levels[np.minimum(idx+4,len(levels)-1)]-levels[np.maximum(idx-4,0)]
            hits = idx[(levels[idx] >= .42*threshold) & (flux[idx] >= 1.25) & (rise>.35*threshold)]
            if len(hits):
                onset = int(hits[0])
                if onset-j<.25*period*100 or np.median(levels[j:onset]) < .56*threshold:
                    at = onset/100-.025
        starts.append(max(0,round(at,4)))
    return starts, regular


def locate_lines(rows, features, beats, duration):
    """Return rows and diagnostic line numbers (zero-based)."""
    gaps = [b-a for a,b in zip(beats,beats[1:]) if b>a]
    if gaps:
        mid = median(gaps)
        steady = [g for g in gaps if abs(g-mid)<mid*.2]
        period = sum(steady)/len(steady) if steady else mid
    else:
        period = .5
    period = min(1.,max(.25,period))
    regions, levels, threshold = _regions(features[1],period,len(rows))
    if not regions:
        return rows, list(range(len(rows)))
    # Map complete lines to runs, without losing repeated lyrics. Blend equal
    # bars and syllable counts to avoid bias towards a dense, fast chorus.
    weights = [len(row["text"].split())**.35 for row in rows]
    cumulative = list(accumulate([0]+weights))
    total = sum(b-a for a,b in regions)
    taken, used, out, review = 0,0,[],[]
    for i,(a,b) in enumerate(regions):
        used += b-a
        target = used*sum(weights)/total
        stop = min(range(taken+1,len(rows)-len(regions)+i+2),key=lambda n:abs(cumulative[n]-target))
        group = rows[taken:stop]
        starts, regular = _boundaries(group,a,b,period,levels,threshold,features[0],beats)
        ends = starts[1:]+[min(duration,b/100+min(.17,.3*period))]
        if not regular or (i==0 and a>100*period) or i>0:
            review.append(taken)
        for idx,(row,start,end) in enumerate(zip(group,starts,ends),taken):
            if start>=end or (out and start<out[-1]["end"]):
                return rows, list(range(len(rows)))
            if (end-start)/len(row["text"].split()) < .09:
                review.append(idx)
            out.append({**row,"start":start,"end":end})
        taken = stop
    return out, sorted(set(review))
