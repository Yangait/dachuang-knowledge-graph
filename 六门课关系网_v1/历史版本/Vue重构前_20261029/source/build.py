"""Build the portable single-file network viewer. No external runtime dependencies."""
from pathlib import Path
import json

source = Path(__file__).resolve().parent
root = source.parent if source.name == 'source' else source
data = json.loads((root / 'data' / 'knowledge-graph.json').read_text(encoding='utf-8'))
template = (source / 'network-viewer.html').read_text(encoding='utf-8')
engine = (source / 'network-engine.js').read_text(encoding='utf-8')
vendor = (source / 'vendor' / 'g6-5.1.1.min.js').read_text(encoding='utf-8')
payload = json.dumps(data, ensure_ascii=False).replace('</', '<\\/')
html = template.replace('__G6_VENDOR__', vendor.replace('</script', '<\\/script')).replace('__NETWORK_ENGINE__', engine.replace('</script', '<\\/script')).replace('__GRAPH_DATA__', payload)
(root / '知识关系浏览.html').write_text(html, encoding='utf-8')
print('已生成：' + str(root / '知识关系浏览.html'))
