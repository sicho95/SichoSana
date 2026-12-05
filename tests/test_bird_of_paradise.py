import json, unittest, importlib.util
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def data(name):
    return json.loads((ROOT/'static/data'/name).read_text())
class BirdOfParadiseTests(unittest.TestCase):
    def test_curriculum_and_sequence(self):
        y=data('yoga.json')
        g=data('pose-guidance.json')['poses']
        poses={p['id']:p for p in y['poses']+y['advancedPoses']}
        self.assertEqual(len(y['poses']),13)
        self.assertEqual(len(y['advancedPoses']),3)
        stages=g['svarga-dvijasana']['learningSteps']
        self.assertEqual(len(stages),29)
        self.assertEqual(sum(s['phase']=='prep' for s in stages),11)
        self.assertEqual(sum(s['phase']=='access' for s in stages),7)
        self.assertTrue(all(s['phase'] in ('prep','access') for s in stages[:18]))
        self.assertTrue(all(s['poseId']!='svarga-dvijasana' for s in stages[:18]))
        self.assertTrue(all(s['poseId'] in poses and s['seconds']>=35 and s['variant'] in ('full','easy','assisted') for s in stages))
        self.assertEqual(sum('Extension facultative' in s['title'] for s in stages),2)
        r=next(r for r in y['sequences'] if r['id']=='envol-oiseau-paradis')
        bird=[s for s in r['steps'] if s['poseId']=='svarga-dvijasana']
        self.assertEqual([s['side'] for s in bird],['droite','gauche'])
        self.assertTrue(all(s['adaptWithVariant'] and 'plié' in s['easyCue'] and s['easyPoseId']=='vrksasana' for s in bird))
        self.assertNotIn('svarga-dvijasana',r['easyPrerequisites'])
        self.assertIn('svarga-dvijasana',r['fullPrerequisites'])
        self.assertTrue(all(s['poseId'] in poses for s in r['steps']))
    def test_voice_clip_plan(self):
        spec=importlib.util.spec_from_file_location('generator',ROOT/'scripts/generate-voice-pack.py')
        gen=importlib.util.module_from_spec(spec);spec.loader.exec_module(gen)
        clips={key for key,_,_ in gen.clips(*(data(n) for n in ('meditations.json','yoga.json','pose-guidance.json','salutations.json','transitions.json')))}
        for i in range(29):
            self.assertIn('learn_stage_svarga-dvijasana_'+str(i).zfill(2),clips)
        for i in range(18):
            for v in ('full','easy'):
                self.assertIn('salutation_envol-oiseau-paradis_'+str(i).zfill(2)+'_'+v,clips)
