import json,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
class ExperienceTests(unittest.TestCase):
    def test_guidance_cadence(self):
        data=json.loads((ROOT/'static/data/meditations.json').read_text())
        self.assertEqual(len(data['sessions']),41)
        for med in data['sessions']:
            counts=[]
            for level in ('discrete','equilibree','enveloppante'):
                rows=med['scripts'][level]
                self.assertEqual(sum(r['seconds'] for r in rows),med['minutes']*60)
                self.assertTrue(all(0<r['seconds']<=med.get('guideIntervals',data['guideIntervals'])[level] for r in rows))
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

    def test_specialized_meditations(self):
        data=json.loads((ROOT/'static/data/meditations.json').read_text())
        sessions={m['id']:m for m in data['sessions']}
        self.assertEqual(len(data['collections']),10)
        self.assertEqual(max(m['minutes'] for m in sessions.values()),35)
        self.assertTrue(all(3<=m['minutes']<=35 for m in sessions.values()))
        for m in sessions.values():
            if 'coverTheme' in m:
                self.assertIn(m['coverTheme'],sessions)
                self.assertNotIn('coverTheme',sessions[m['coverTheme']])
        for c in data['collections']:
            self.assertTrue(set(c['sessions'])<=set(sessions))
        for mode,rows in sessions['sommeil-long']['scripts'].items():
            self.assertGreater(rows[-1]['seconds'],rows[0]['seconds'])

    def test_closings(self):
        data=json.loads((ROOT/'static/data/meditations.json').read_text())
        self.assertEqual(set(data['closings']),{'yoga','kids','learning','awake','sleep'})
        for k,c in data['closings'].items():
            self.assertIn('merci',c['text'].lower())
            self.assertIn('termin',c['text'].lower() if k!='awake' else c['text'].lower().replace('fin','terminée'))
        for m in data['sessions']:
            self.assertEqual(m['closing'],'sleep' if m['id'] in ('sommeil','coucher','sommeil-long','nidra','repos-profond') else 'awake')
        self.assertNotIn('ouvrir les yeux',data['closings']['sleep']['text'])

        self.assertNotIn('bonne nuit',data['closings']['sleep']['text'].lower())
        self.assertIn('repose-toi bien',data['closings']['sleep']['text'].lower())

    def test_kids_reverse_routes(self):
        kids=json.loads((ROOT/'static/data/meditations.json').read_text())['kids']
        parts=json.loads((ROOT/'static/data/pose-guidance.json').read_text())['kidsBridges']
        for series in kids['series']:
            for before,after in zip(series['steps'],series['steps'][1:]):
                route=parts[after+'>'+before]
                self.assertEqual(len(route),2)
                self.assertTrue(all(text.strip() for text in route))
