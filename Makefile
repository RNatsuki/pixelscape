CXX      ?= g++
CXXFLAGS ?= -O2 -Wall -Wextra
LDFLAGS  ?= -lEGL -lGLESv2
PREFIX   ?= /usr
DESTDIR  ?=

BIN := render_shader
X11_BIN := pixelscape-x11

.PHONY: all clean install render-thumbs

all: $(BIN) $(X11_BIN)

$(BIN): render_shader.cpp
	$(CXX) $(CXXFLAGS) -o $@ $< $(LDFLAGS)

$(X11_BIN): native/pixelscape_x11.cpp
	$(CXX) $(CXXFLAGS) -o $@ $< -lX11 -lGL

render-thumbs: $(BIN)
	@mkdir -p thumbnails
	@for f in library/*.frag; do \
		id=$$(basename "$$f" .frag); \
		echo "Rendering $$id..."; \
		EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 ./$(BIN) "$$f" "/tmp/$${id}.ppm" 640 360 || exit 1; \
		ffmpeg -y -loglevel error -i "/tmp/$${id}.ppm" "thumbnails/$${id}.png" || exit 1; \
	done
	@echo "All thumbnails rendered."

install: $(BIN) $(X11_BIN)
	install -Dm755 pixelscape.py "$(DESTDIR)$(PREFIX)/lib/pixelscape/pixelscape.py"
	install -Dm755 $(BIN) "$(DESTDIR)$(PREFIX)/lib/pixelscape/$(BIN)"
	install -Dm755 $(X11_BIN) "$(DESTDIR)$(PREFIX)/lib/pixelscape/$(X11_BIN)"
	install -dm755 "$(DESTDIR)$(PREFIX)/bin"
	ln -sf "$(PREFIX)/lib/pixelscape/pixelscape.py" "$(DESTDIR)$(PREFIX)/bin/pixelscape"
	install -Dm644 vault.json "$(DESTDIR)$(PREFIX)/share/pixelscape/vault.json"
	install -dm755 "$(DESTDIR)$(PREFIX)/share/pixelscape/library"
	install -dm755 "$(DESTDIR)$(PREFIX)/share/pixelscape/thumbnails"
	install -m644 library/*.frag "$(DESTDIR)$(PREFIX)/share/pixelscape/library/"
	install -m644 thumbnails/*.png "$(DESTDIR)$(PREFIX)/share/pixelscape/thumbnails/"
	install -Dm644 packaging/pixelscape.desktop "$(DESTDIR)$(PREFIX)/share/applications/pixelscape.desktop"
	install -Dm644 packaging/pixelscape.png "$(DESTDIR)$(PREFIX)/share/icons/hicolor/256x256/apps/pixelscape.png"
	install -Dm644 LICENSE "$(DESTDIR)$(PREFIX)/share/licenses/pixelscape/LICENSE"

clean:
	rm -f $(BIN) $(X11_BIN)
