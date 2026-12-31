// Pixelscape Native X11 Live Shader Wallpaper Host
// Runs animated Shadertoy-compatible .frag wallpapers directly on the desktop
// background layer of any X11 Linux environment (XFCE, Cinnamon, MATE, LXQt,
// i3, bspwm, Openbox, GNOME X11, KDE X11, etc.) with zero external tools.

#define GL_GLEXT_PROTOTYPES
#include <X11/Xlib.h>
#include <X11/Xatom.h>
#include <GL/gl.h>
#include <GL/glx.h>
#include <GL/glext.h>

#include <chrono>
#include <csignal>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <fstream>
#include <sstream>
#include <string>
#include <thread>

static volatile sig_atomic_t g_running = 1;

static void handleSignal(int) {
    g_running = 0;
}

static std::string readFile(const char* path) {
    std::ifstream f(path);
    if (!f) return "";
    std::stringstream ss;
    ss << f.rdbuf();
    return ss.str();
}

static void setDesktopHints(Display* dpy, Window win) {
    Atom wmType = XInternAtom(dpy, "_NET_WM_WINDOW_TYPE", False);
    Atom wmDesktop = XInternAtom(dpy, "_NET_WM_WINDOW_TYPE_DESKTOP", False);
    XChangeProperty(dpy, win, wmType, XA_ATOM, 32, PropModeReplace,
                    reinterpret_cast<unsigned char*>(&wmDesktop), 1);

    Atom wmState = XInternAtom(dpy, "_NET_WM_STATE", False);
    Atom states[4] = {
        XInternAtom(dpy, "_NET_WM_STATE_BELOW", False),
        XInternAtom(dpy, "_NET_WM_STATE_STICKY", False),
        XInternAtom(dpy, "_NET_WM_STATE_SKIP_TASKBAR", False),
        XInternAtom(dpy, "_NET_WM_STATE_SKIP_PAGER", False)
    };
    XChangeProperty(dpy, win, wmState, XA_ATOM, 32, PropModeReplace,
                    reinterpret_cast<unsigned char*>(states), 4);

    // Pin to all virtual desktops (-1 = 0xFFFFFFFF)
    Atom wmDesktopNum = XInternAtom(dpy, "_NET_WM_DESKTOP", False);
    unsigned long allDesktops = 0xFFFFFFFFUL;
    XChangeProperty(dpy, win, wmDesktopNum, XA_CARDINAL, 32, PropModeReplace,
                    reinterpret_cast<unsigned char*>(&allDesktops), 1);
}

static GLuint compileShader(GLenum type, const char* src) {
    GLuint s = glCreateShader(type);
    glShaderSource(s, 1, &src, nullptr);
    glCompileShader(s);
    GLint ok = 0;
    glGetShaderiv(s, GL_COMPILE_STATUS, &ok);
    if (!ok) {
        char log[2048];
        glGetShaderInfoLog(s, sizeof(log), nullptr, log);
        std::fprintf(stderr, "pixelscape-x11 shader error:\n%s\n", log);
        glDeleteShader(s);
        return 0;
    }
    return s;
}

int main(int argc, char** argv) {
    if (argc < 2) {
        std::fprintf(stderr, "Usage: %s <shader.frag> [--fps 24] [--speed 0.75] [--mouse 1]\n", argv[0]);
        return 2;
    }

    const char* fragPath = argv[1];
    int targetFps = 24;
    float speed = 0.75f;
    bool mouseEnabled = true;

    for (int i = 2; i < argc; ++i) {
        if (std::strcmp(argv[i], "--fps") == 0 && i + 1 < argc) {
            targetFps = std::max(1, std::min(120, std::atoi(argv[++i])));
        } else if (std::strcmp(argv[i], "--speed") == 0 && i + 1 < argc) {
            speed = std::max(0.05f, std::min(4.0f, std::strtof(argv[++i], nullptr)));
        } else if (std::strcmp(argv[i], "--mouse") == 0 && i + 1 < argc) {
            mouseEnabled = std::atoi(argv[++i]) != 0;
        }
    }

    std::string userCode = readFile(fragPath);
    if (userCode.empty()) {
        std::fprintf(stderr, "pixelscape-x11: cannot read %s\n", fragPath);
        return 1;
    }

    std::signal(SIGINT, handleSignal);
    std::signal(SIGTERM, handleSignal);

    Display* dpy = XOpenDisplay(nullptr);
    if (!dpy) {
        std::fprintf(stderr, "pixelscape-x11: XOpenDisplay failed\n");
        return 1;
    }

    int screen = DefaultScreen(dpy);
    Window root = RootWindow(dpy, screen);
    int W = DisplayWidth(dpy, screen);
    int H = DisplayHeight(dpy, screen);

    int glxAttr[] = {
        GLX_RGBA,
        GLX_DOUBLEBUFFER,
        GLX_RED_SIZE, 8,
        GLX_GREEN_SIZE, 8,
        GLX_BLUE_SIZE, 8,
        GLX_ALPHA_SIZE, 8,
        None
    };
    XVisualInfo* vi = glXChooseVisual(dpy, screen, glxAttr);
    if (!vi) {
        std::fprintf(stderr, "pixelscape-x11: glXChooseVisual failed\n");
        XCloseDisplay(dpy);
        return 1;
    }

    Colormap cmap = XCreateColormap(dpy, root, vi->visual, AllocNone);
    XSetWindowAttributes swa{};
    swa.colormap = cmap;
    swa.event_mask = StructureNotifyMask | ExposureMask;

    Window win = XCreateWindow(
        dpy, root, 0, 0, static_cast<unsigned int>(W), static_cast<unsigned int>(H),
        0, vi->depth, InputOutput, vi->visual, CWColormap | CWEventMask, &swa
    );
    XStoreName(dpy, win, "Pixelscape Wallpaper");
    setDesktopHints(dpy, win);
    XMapWindow(dpy, win);
    XLowerWindow(dpy, win);
    XFlush(dpy);

    GLXContext ctx = glXCreateContext(dpy, vi, nullptr, GL_TRUE);
    if (!ctx) {
        std::fprintf(stderr, "pixelscape-x11: glXCreateContext failed\n");
        XDestroyWindow(dpy, win);
        XCloseDisplay(dpy);
        return 1;
    }
    glXMakeCurrent(dpy, win, ctx);

    const char* vsSrc =
        "#version 130\n"
        "void main() { gl_Position = gl_Vertex; }\n";
    std::string fsSrc =
        "#version 130\n"
        "uniform vec3 iResolution;\n"
        "uniform float iTime;\n"
        "uniform vec4 iMouse;\n"
        "out vec4 _outColor;\n"
        + userCode +
        "\nvoid main() { mainImage(_outColor, gl_FragCoord.xy); }\n";

    GLuint vs = compileShader(GL_VERTEX_SHADER, vsSrc);
    GLuint fs = compileShader(GL_FRAGMENT_SHADER, fsSrc.c_str());
    if (!vs || !fs) {
        glXMakeCurrent(dpy, None, nullptr);
        glXDestroyContext(dpy, ctx);
        XDestroyWindow(dpy, win);
        XCloseDisplay(dpy);
        return 1;
    }

    GLuint prog = glCreateProgram();
    glAttachShader(prog, vs);
    glAttachShader(prog, fs);
    glLinkProgram(prog);
    GLint linked = 0;
    glGetProgramiv(prog, GL_LINK_STATUS, &linked);
    if (!linked) {
        char log[2048];
        glGetProgramInfoLog(prog, sizeof(log), nullptr, log);
        std::fprintf(stderr, "pixelscape-x11 link error:\n%s\n", log);
        return 1;
    }
    glUseProgram(prog);

    GLint uRes = glGetUniformLocation(prog, "iResolution");
    GLint uTime = glGetUniformLocation(prog, "iTime");
    GLint uMouse = glGetUniformLocation(prog, "iMouse");

    auto startTime = std::chrono::steady_clock::now();
    auto frameDur = std::chrono::microseconds(1000000 / targetFps);

    while (g_running) {
        auto frameStart = std::chrono::steady_clock::now();

        while (XPending(dpy) > 0) {
            XEvent ev;
            XNextEvent(dpy, &ev);
            if (ev.type == ConfigureNotify) {
                W = ev.xconfigure.width;
                H = ev.xconfigure.height;
                XLowerWindow(dpy, win);
            }
        }

        float mx = 0.0f, my = 0.0f;
        if (mouseEnabled) {
            Window rr, cr;
            int rx = 0, ry = 0, wx = 0, wy = 0;
            unsigned int mask = 0;
            if (XQueryPointer(dpy, root, &rr, &cr, &rx, &ry, &wx, &wy, &mask)) {
                mx = static_cast<float>(rx);
                my = static_cast<float>(H - ry);
            }
        }

        float elapsed = std::chrono::duration<float>(frameStart - startTime).count() * speed;

        glViewport(0, 0, W, H);
        if (uRes >= 0) glUniform3f(uRes, static_cast<float>(W), static_cast<float>(H), 1.0f);
        if (uTime >= 0) glUniform1f(uTime, elapsed);
        if (uMouse >= 0) glUniform4f(uMouse, mx, my, 0.0f, 0.0f);

        glBegin(GL_QUADS);
        glVertex2f(-1.0f, -1.0f);
        glVertex2f( 1.0f, -1.0f);
        glVertex2f( 1.0f,  1.0f);
        glVertex2f(-1.0f,  1.0f);
        glEnd();

        glXSwapBuffers(dpy, win);

        auto frameEnd = std::chrono::steady_clock::now();
        auto spent = frameEnd - frameStart;
        if (spent < frameDur) {
            std::this_thread::sleep_for(frameDur - spent);
        }
    }

    glXMakeCurrent(dpy, None, nullptr);
    glXDestroyContext(dpy, ctx);
    XDestroyWindow(dpy, win);
    XFreeColormap(dpy, cmap);
    XFree(vi);
    XCloseDisplay(dpy);
    return 0;
}
