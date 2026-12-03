"""Stamp page numbers onto the paper PDF (called by build.mjs).

usage: python -I stamp-pagenumbers.py <pdf> <front_pages>

front_pages = pages before Chapter 1 (cover + abstract + contents + list of tables + list of figures = 5).
Page 1 (cover) counts as I but shows no number; pages 2..front_pages show roman (II, III);
Chapter 1 onwards shows 1, 2, 3 ... Needs PyMuPDF (`pip install pymupdf`).
"""
import os
import sys
import pymupdf as fitz  # PyMuPDF

ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"]
path, front = sys.argv[1], int(sys.argv[2])
doc = fitz.open(path)
font = fitz.Font("tiro")  # Times Roman
for i, page in enumerate(doc):
    if i == 0:
        continue
    label = ROMAN[i] if i < front else str(i - front + 1)
    w = page.rect.width
    x = (w - font.text_length(label, fontsize=10)) / 2
    page.insert_text((x, page.rect.height - 54), label, fontsize=10, fontname="tiro")
doc.save(path + ".tmp", garbage=3, deflate=True)
doc.close()
os.replace(path + ".tmp", path)
