import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from enrich import merge_trade

class TradeRefreshTests(unittest.TestCase):
    def test_aggregate_refresh_preserves_detailed_and_replaces_same_grain(self):
        line=dict(reporter='NL',partner='ID',direction='ID-EU',year=2023,code='09011100',classification='CN2023',currency='EUR',value=10,source='https://example.org/old')
        total={**line,'code':'TOTAL','classification':'AGGREGATE','value':100}
        refreshed={**total,'value':120,'source':'https://example.org/new'}
        rows=merge_trade([line,total],[refreshed])
        self.assertEqual(len(rows),2)
        self.assertIn(line,rows)
        self.assertIn(refreshed,rows)
        with self.assertRaises(ValueError):merge_trade([], [total,refreshed])

if __name__=='__main__':unittest.main()
