import json,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
class ExperienceTests(unittest.TestCase):
    def test_guidance_cadence(self):
        data=json.loads((ROOT/'static/data/meditations.json').read_text())
        self.assertEqual(len(data['sessions']),12)
        for med in data['sessions']:
            counts=[]
            for level in ('discrete','equilibree','enveloppante'):
                rows=med['scripts'][level]
                self.assertEqual(sum(r['seconds'] for r in rows),med['minutes']*60)
                self.assertTrue(all(0<r['seconds']<=data['guideIntervals'][level] for r in rows))
                self.assertEqual(len({r['text'] for r in rows}),len(rows))
                counts.append(len(rows))
            self.assertLess(counts[0],counts[1])
            self.assertLess(counts[1],counts[2])
    def test_kids(self):
        data=json.loads((ROOT/'static/data/meditations.json').read_text())['kids']
        self.assertEqual(len(data['poses']),9)
        self.assertEqual(len(data['series']),2)
        self.assertEqual(data['holdSeconds'],30)
        self.assertEqual(data['transitionSeconds'],20)
        for p in data['poses']:
            self.assertTrue(p['hold'] and p['hold']!=p['text'])
        expected=set()
        for r in data['series']:
            self.assertEqual(len(r['steps']),6)
            self.assertEqual(len(r['seconds']),len(r['steps']))
            self.assertEqual(sum(r['seconds']),180)
            self.assertTrue(all(s==30 for s in r['seconds']))
            self.assertTrue(set(r['steps'])<={p['id'] for p in data['poses']})
            expected.update(a+'>'+b for a,b in zip(r['steps'],r['steps'][1:]))
        self.assertEqual(set(data['routes']),expected)
