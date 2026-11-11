import importlib.util, sys
from pathlib import Path
skill=Path('C:/Users/legio/.codex/plugins/cache/openai-primary-runtime/documents/26.1105.12137/skills/documents/render_docx.py')
spec=importlib.util.spec_from_file_location('render_docx',skill);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
pdf=Path.cwd().parent/'output/03_Artikel_Wattara_IABEE.pdf'
module.convert_to_pdf=lambda *a,**kw:(str(pdf),'PDF exported using installed Microsoft Word, no LibreOffice fallback used.')
sys.argv=[str(skill),str(pdf.with_suffix('.docx')),'--output_dir',str(Path.cwd()/'article-pages'),'--dpi','130']
module.main()
