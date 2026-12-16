from pathlib import Path
import json
root=Path(__file__).resolve().parent
out=root.parent
data=json.loads((out/'data'/'knowledge-graph.json').read_text(encoding='utf-8'))
embedded=json.dumps(data,ensure_ascii=False).replace('</','<\\/')
html=(root/'network-viewer.html').read_text(encoding='utf-8')
engine=(root/'network-engine.js').read_text(encoding='utf-8')
(out/'知识关系浏览.html').write_text(html.replace('__GRAPH_DATA__',embedded).replace('__NETWORK_ENGINE__',engine),encoding='utf-8')
print('已更新知识关系浏览.html')
