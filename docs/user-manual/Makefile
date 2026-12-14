.PHONY: pdf clean

OUT_PDF := ../releases/0.1.0/Turnnote_User_Manual.pdf

pdf:
	xelatex -interaction=nonstopmode -halt-on-error main.tex
	xelatex -interaction=nonstopmode -halt-on-error main.tex
	cp main.pdf $(OUT_PDF)
	rm -f main.pdf main.aux main.log main.out main.toc

clean:
	rm -f main.pdf main.aux main.log main.out main.toc
