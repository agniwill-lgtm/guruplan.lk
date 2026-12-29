"""Copies js/arcade-core.js to the end of tools/potti_endpoint.gs (phone and server must play by the same rules). Afterwards the script has to be deployed again."""
import os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); G = os.path.join(R, 'tools', 'potti_endpoint.gs'); M = '/* ==== GPCore: js/arcade-core.js, copied by tools/make_endpoint.py – do not edit here ==== */\n'
s = open(G, encoding='utf-8').read().split(M)[0]; c = open(os.path.join(R, 'js', 'arcade-core.js'), encoding='utf-8').read().split("if (typeof module")[0]
open(G, 'w', encoding='utf-8', newline='\n').write(s + M + c)
