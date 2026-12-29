#!/usr/bin/env python3
"""GuruPlan – OCR of a scanned Tamil guide → text with the page marks that build_packs.py reads.
  python3 ocr_pdf.py IN.pdf OUT.txt [--dpi 200] [--jobs 2]     (needs poppler, tesseract, tam.traineddata; TESSDATA_PREFIX)"""
import argparse, concurrent.futures as cf, os, re, subprocess, sys, tempfile


LANG = 'tam'


def page(pdf, n, dpi, tmp):
    b = os.path.join(tmp, 'p%04d' % n)
    subprocess.run(['pdftoppm', '-r', str(dpi), '-gray', '-f', str(n), '-l', str(n), '-singlefile', '-png', pdf, b], check=True, stderr=subprocess.DEVNULL)
    r = subprocess.run(['tesseract', b + '.png', '-', '-l', LANG, '--psm', '4'], capture_output=True, text=True, env=dict(os.environ, OMP_THREAD_LIMIT='1'))
    os.remove(b + '.png')
    t = re.sub('[\u200b-\u200f\u202a-\u202e\u2066-\u2069]', '', r.stdout)
    return n, re.sub(r'\n{3,}', '\n\n', t).strip()


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('pdf'); ap.add_argument('out'); ap.add_argument('--dpi', type=int, default=200); ap.add_argument('--jobs', type=int, default=os.cpu_count() or 2)
    ap.add_argument('--lang', default='tam', help='tam, or tam+ara for the Arabic guides')
    a = ap.parse_args(); global LANG; LANG = a.lang
    n = int(re.search(r'Pages:\s*(\d+)', subprocess.run(['pdfinfo', a.pdf], capture_output=True, text=True).stdout).group(1))
    with tempfile.TemporaryDirectory() as tmp, cf.ThreadPoolExecutor(a.jobs) as ex:
        res = dict(ex.map(lambda i: page(a.pdf, i, a.dpi, tmp), range(1, n + 1)))
    with open(a.out, 'w', encoding='utf-8') as f:
        for i in range(1, n + 1): f.write('===== பக்கம் / Page %d =====\n%s\n\n' % (i, res[i]))
    print('%d பக்கங்கள் · %d எழுத்து → %s' % (n, sum(len(t) for t in res.values()), a.out))


if __name__ == '__main__': main()
