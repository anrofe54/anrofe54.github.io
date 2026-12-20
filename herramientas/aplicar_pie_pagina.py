#!/usr/bin/env python3
"""Regenera el pie bilingüe y el enlace «Sobre Trufamania», sin publicar."""

import argparse
from html import escape, unescape
import json
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
SKIP = {"google586dea1f497d9505.html", "edisclaimer.htm"}
FOOT = re.compile(r'<footer\b[^>]*\bclass="site-footer\b[^"]*"[^>]*>.*?</footer>', re.S | re.I)
NAV = re.compile(r'(<nav\b[^>]*\baria-label="(?:Menú principal|Main navigation)"[^>]*>)(.*?)(</nav>)', re.S)
LANG = re.compile(r'<html\b[^>]*\blang="(es|en)"', re.I)

def link(url, label, attrs=''):
    return f'<a href="{escape(url, quote=True)}"{attrs}>{escape(label)}</a>'

def opposite(n, s, nav, lang, fallback, root):
    for tag in re.findall(r'<a\b[^>]*>', nav, re.I):
        if not re.search(r'\bclass="[^"]*\bheader-language\b', tag):
            continue
        match = re.search(r'\bhref="([^"]+)"', tag)
        if match:
            dest = unescape(match[1])
            u = urlsplit(dest)
            if u.netloc in {'trufamania.com','www.trufamania.com'}:
                return u.path.lstrip('/') + ('#'+u.fragment if u.fragment else '')
            if not u.netloc and not u.scheme:
                return dest
    if n == 'privacidad.html':
        return 'privacidad.html#english'
    for tag in re.findall(r'<link\b[^>]*>', s, re.I):
        if f'hreflang="{lang}"' not in tag:
            continue
        m=re.search(r'\bhref="([^"]+)"',tag)
        if m:
            u=urlsplit(unescape(m[1])); dest=u.path.lstrip('/')
            if not dest:return fallback
            if (root/unquote(dest)).is_file(): return dest+('#'+u.fragment if u.fragment else '')
    return fallback

def render(n, s, config, root):
    lang = LANG.search(s)
    nav = list(NAV.finditer(s))
    if not lang or len(nav) != 1 or len(FOOT.findall(s)) != 1:
        raise ValueError(f'{n}: falta un pie, menú o idioma inequívoco')
    lang = lang[1].lower()
    d = config[lang]
    absolute = '/' if n == '404.html' else ''
    home = absolute + ('index.html' if lang == 'es' else 'index-en.html')
    destlang, targetlang, fallback = d['idioma']
    dest = opposite(n,s,nav[0][2],targetlang,fallback,root)
    if absolute: dest = '/' + dest.lstrip('/')
    name = config['nombre']
    email = config['correo']
    about, about_url = d['sobre']
    legal, legal_url = d['legal']
    expl = ''.join(f'<li>{link(absolute+url,label)}</li>' for label,url in d['enlaces'])
    contact = ''.join('<li>'+a+'</li>' for a in [
        link(absolute+about_url,about),link('mailto:'+email,email),link(absolute+legal_url,legal)])
    foot = (
        '<footer class="site-footer">\n<div class="wrap footer-inner">\n'
        '<div class="footer-columns">\n'
        f'<section class="footer-intro"><p class="footer-brand">{link(home,name)}</p><p>{escape(d["descripcion"])}</p></section>\n'
        f'<nav class="footer-links" aria-label="{escape(d["explorar"])}"><p class="footer-heading">{escape(d["explorar"])}</p><ul>{expl}</ul></nav>\n'
        f'<nav class="footer-links" aria-label="{escape(d["contacto"])}"><p class="footer-heading">{escape(d["contacto"])}</p><ul>{contact}</ul></nav>\n'
        '</div>\n'
        f'<div class="footer-bottom"><p>© {escape(name)} — {escape(config["autores"][lang])}</p>'
        + link(dest,destlang,f' class="footer-language" hreflang="{targetlang}" lang="{targetlang}"')
        + '</div>\n</div>\n</footer>'
    )
    is_current = ' aria-current="page"' if n == about_url else ''
    new_about=link(absolute+about_url,about, ' class="nav-about"'+is_current)
    def menu(m):
        inner=re.sub(r'<a\b[^>]*\bclass="nav-about"[^>]*>.*?</a>', '', m[2], flags=re.S)
        return m[1]+inner+new_about+m[3]
    return FOOT.sub(lambda _:foot,NAV.sub(menu,s,count=1),count=1)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="Escribe los cambios locales.")
    parser.add_argument("--root", type=Path, default=ROOT, help="Carpeta de páginas; por defecto, la raíz del repositorio.")
    args=parser.parse_args()
    root=args.root.resolve()
    config=json.loads((ROOT/'fragmentos/pie-pagina.json').read_text(encoding='utf-8'))
    if config['nombre'] != 'Trufamania' or not re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+',config['correo']):
        raise ValueError('Nombre o dirección de correo inválidos.')
    edits=[]; count=0
    for p in sorted(root.iterdir()):
        if not p.is_file() or p.suffix.lower() not in {'.htm','.html'} or p.name in SKIP: continue
        s=p.read_bytes().decode('utf-8')
        new=render(p.name,s,config,root)
        assert render(p.name,new,config,root)==new, p.name
        if new!=s:edits.append((p,new))
        count+=1
    if args.apply:
        for p,new in edits:p.write_bytes(new.encode('utf-8'))
    print(f'Páginas revisadas: {count}. Cambios: {len(edits)}.'+(' Simulación, sin escribir.' if not args.apply else ''))

if __name__ == '__main__':
    main()
