"""Ground-plane perspective for 2D stages. Units are at camera zoom 1."""
import math
from copy import deepcopy


def _finite(v):
    return type(v) in (int, float) and math.isfinite(v)


def compile_perspective(direction, cast, duration):
    raw = direction.get('perspective', {})
    if not isinstance(raw, dict) or not isinstance(raw.get('actors', {}), dict):
        raise ValueError('perspective.actors must be a map')
    near, horizon = raw.get('nearY', 690), raw.get('horizonY', 250)
    if not (_finite(near) and _finite(horizon) and near > horizon):
        raise ValueError('perspective needs nearY > horizonY')
    actors = deepcopy(raw.get('actors', {}))
    ages = (direction.get('safety') or {}).get('ages', {}) if isinstance(direction.get('safety'), dict) else {}
    pairs = []
    for family in direction.get('families', {}).values():
        members = family['members']
        def age(name):
            band = cast[name].get('ageBand')
            if band in ('adult','preschool','child'):
                return band
            if isinstance(ages, dict) and ages.get(name) in ('adult','preschool','child'):
                return ages[name]
            profile = members[name]
            role = str(profile.get('role', '')).casefold().split()
            if role and role[0] in ('mẹ','bố','ba','cha','mom','mother','father','dad'):
                return 'adult'
            if role and role[0] in ('bé','con','kitten','child'):
                return 'child'
        for adult in members:
            if age(adult) != 'adult':
                continue
            for child in members:
                if age(child) not in ('preschool','child') or cast[child]['kind'] != cast[adult]['kind']:
                    continue
                actors.setdefault(adult, {})
                actors.setdefault(child, {})
                pairs.append(dict(adult=adult, child=child))
    if not actors:
        return None
    for name, spec in actors.items():
        if name not in cast or not isinstance(spec, dict):
            raise ValueError(f'Unknown perspective actor or invalid profile: {name}')
        for key in ('height','drawingHeight'):
            if key in spec and (not _finite(spec[key]) or spec[key] <= 0):
                raise ValueError(f'Invalid perspective {name}.{key}')
        if not _finite(spec.get('footOffset', 0)):
            raise ValueError(f'Invalid perspective {name}.footOffset')
        if 'ground' in spec:
            keys = spec['ground']
            if not isinstance(keys, list) or not keys:
                raise ValueError(f'Empty ground path for {name}')
            last = -1
            for row in keys:
                if (not isinstance(row, list) or len(row) != 2 or not all(map(_finite, row))
                        or not (0 <= row[0] <= duration and row[0] > last and row[1] > horizon)):
                    raise ValueError(f'{name}.ground needs increasing [seconds, groundY] below horizon')
                last = row[0]
    for pair in pairs:
        a, b = actors[pair['adult']], actors[pair['child']]
        a.setdefault('height', b.get('height', 300) * 1.65)
        b.setdefault('height', a['height'] / 1.65)
        if a['height'] < 1.4 * b['height']:
            raise ValueError(f"Family size: {pair['adult']} needs at least 1.4 times {pair['child']} height")
    for name, spec in actors.items():
        if 'height' not in spec:
            raise ValueError(f'Missing perspective height for {name}')
    return dict(horizonY=horizon, nearY=near, actors=actors, pairs=pairs)
