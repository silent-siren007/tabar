"""Parse the exported Tabar content documents (Markdown) into a generic tree."""
import re

def clean(s):
    s = s.replace('\\[', '[').replace('\\]', ']').replace('\\_', '_').replace('\\*', '*').replace('\\-', '-').replace('\\.', '.').replace('\\~', '~')
    return s.strip()

REF = re.compile(r'\s*\[([a-z0-9_,\s]+)\]\s*$')
def split_refs(s):
    m = REF.search(s)
    if m and re.fullmatch(r'[a-z0-9_]+(\s*,\s*[a-z0-9_]+)*', m.group(1).strip()):
        return s[:m.start()].strip(), [r.strip() for r in m.group(1).split(',')]
    return s, []

def unbold(s): return re.sub(r'\*\*(.+?)\*\*', r'\1', s)

def parse(text):
    root = {'level': 0, 'title': '', 'fields': [], 'paras': [], 'bullets': [], 'children': []}
    stack = [root]
    for raw in text.split('\n'):
        line = clean(raw)
        if not line: continue
        m = re.match(r'(#{1,5})\s+(.*)', line)
        if m:
            lvl = len(m.group(1)); node = {'level': lvl, 'title': unbold(m.group(2)).strip(), 'fields': [], 'paras': [], 'bullets': [], 'children': []}
            while stack[-1]['level'] >= lvl: stack.pop()
            stack[-1]['children'].append(node); stack.append(node); continue
        cur = stack[-1]
        b = re.match(r'[-*]\s+(.*)', line)
        if b:
            t, refs = split_refs(b.group(1)); lab = None
            mm = re.match(r'\*\*(.+?):?\*\*:?\s*(.*)', t)
            if mm: lab, t = mm.group(1).rstrip(':').strip(), mm.group(2).lstrip('—– ').strip()
            cur['bullets'].append({'label': lab, 'text': unbold(t), 'refs': refs}); continue
        f = re.match(r'\*\*([^*]+?):\*\*\s*(.*)', line)
        if f and not cur['paras'] and not cur['bullets'] or (f and len(f.group(1)) < 60 and line.startswith('**')):
            v, refs = split_refs(f.group(2)); cur['fields'].append({'key': f.group(1).strip(), 'value': unbold(v), 'refs': refs}); continue
        t, refs = split_refs(line); cur['paras'].append({'text': unbold(t), 'refs': refs})
    return root

def shape(n, d=0):
    return (len(n['fields']), len(n['paras']), len(n['bullets']), tuple(shape(c, d + 1) for c in n['children']))
