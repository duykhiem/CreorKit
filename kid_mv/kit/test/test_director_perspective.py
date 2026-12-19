import unittest
from copy import deepcopy
from kit.director_perspective import compile_perspective
from kit.director_blocking import block


class PerspectiveTest(unittest.TestCase):
    def setUp(self):
        self.cast = dict(small=dict(kind='cat', ageBand='preschool'),
                         big=dict(kind='cat', ageBand='adult'))
        self.plan = dict(families={'family': dict(members={'small': {}, 'big': {}})})

    def test_family_defaults_without_changing_cast(self):
        before = deepcopy(self.plan)
        p = compile_perspective(self.plan, self.cast, 4)
        self.assertEqual(self.plan, before)
        self.assertAlmostEqual(p['actors']['big']['height']/p['actors']['small']['height'], 1.65)
        self.assertEqual(compile_perspective({}, self.cast, 4), None)

    def test_unknown_age_or_other_species(self):
        self.cast['big']['kind'] = 'bird'
        self.assertIsNone(compile_perspective(self.plan, self.cast, 4))
        self.cast['big'] = dict(kind='cat')
        self.assertIsNone(compile_perspective(self.plan, self.cast, 4))

    def test_near_plane_camera_does_not_cancel_approach(self):
        self.plan['perspective'] = dict(nearY=740, horizonY=240, actors={
            'big': dict(height=520, ground=[[0,490],[4,740]])})
        p = compile_perspective(self.plan, self.cast, 4)
        board = block([dict(start=0, end=4, actor='big', action='idle', id='a')],
                      self.cast, 4, perspective=p)
        self.assertEqual(board['performances'][0]['path'][0][2], 740)
        self.assertAlmostEqual(board['world']['camera'][0]['zoom'], max(.74, .425*900/520))
        self.assertAlmostEqual(p['actors']['small']['height'], 520/1.65)

    def test_invalid_plans(self):
        for spec in [dict(actors={'big':dict(height=300),'small':dict(height=300)}),
                     dict(nearY=10, horizonY=10), dict(actors={'big':dict(ground=[[0,200]])}),
                     dict(actors={'small':dict(ground=[[2,300],[1,350]])}),
                     dict(actors={'missing':dict(height=200)})]:
            with self.subTest(spec=spec), self.assertRaises(ValueError):
                compile_perspective(dict(self.plan, perspective=spec), self.cast, 4)
