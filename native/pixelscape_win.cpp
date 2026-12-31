// Pixelscape Native Live Wallpaper Engine for Windows 10/11 (Zero External Tools!)
// Attaches a hardware-accelerated OpenGL 3.3 fragment shader directly behind the
// Windows desktop icons (Progman -> 0x052C -> WorkerW), with a built-in System Tray
// menu to switch between all bundled shaders, pause/resume, randomize, or adjust FPS.
//
// Build (MSVC / CMake):
//   cmake -B build && cmake --build build --config Release
// Usage:
//   pixelscape-wallpaper.exe [--shader library/moonlit-lighthouse-sea.frag] [--fps 24] [--speed 0.8]

#ifdef _WIN32

#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include <windows.h>
#include <windowsx.h>
#include <shellapi.h>
#include <GL/gl.h>

#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <fstream>
#include <sstream>
#include <string>
#include <vector>

// Minimal OpenGL 2.0/3.0 shader extension typedefs (avoids needing GLEW/GLAD!)
#ifndef GL_VERTEX_SHADER
#define GL_VERTEX_SHADER   0x8B31
#define GL_FRAGMENT_SHADER 0x8B30
#define GL_COMPILE_STATUS  0x8B81
#define GL_LINK_STATUS     0x8B82
#define GL_INFO_LOG_LENGTH 0x8B84
#endif

typedef char GLchar;
typedef ptrdiff_t GLsizeiptr;

static GLuint (APIENTRY *p_glCreateShader)(GLenum) = nullptr;
static void   (APIENTRY *p_glShaderSource)(GLuint, GLsizei, const GLchar* const*, const GLint*) = nullptr;
static void   (APIENTRY *p_glCompileShader)(GLuint) = nullptr;
static void   (APIENTRY *p_glGetShaderiv)(GLuint, GLenum, GLint*) = nullptr;
static void   (APIENTRY *p_glGetShaderInfoLog)(GLuint, GLsizei, GLsizei*, GLchar*) = nullptr;
static void   (APIENTRY *p_glDeleteShader)(GLuint) = nullptr;
static GLuint (APIENTRY *p_glCreateProgram)(void) = nullptr;
static void   (APIENTRY *p_glAttachShader)(GLuint, GLuint) = nullptr;
static void   (APIENTRY *p_glLinkProgram)(GLuint) = nullptr;
static void   (APIENTRY *p_glGetProgramiv)(GLuint, GLenum, GLint*) = nullptr;
static void   (APIENTRY *p_glGetProgramInfoLog)(GLuint, GLsizei, GLsizei*, GLchar*) = nullptr;
static void   (APIENTRY *p_glDeleteProgram)(GLuint) = nullptr;
static void   (APIENTRY *p_glUseProgram)(GLuint) = nullptr;
static GLint  (APIENTRY *p_glGetUniformLocation)(GLuint, const GLchar*) = nullptr;
static void   (APIENTRY *p_glUniform1f)(GLint, GLfloat) = nullptr;
static void   (APIENTRY *p_glUniform3f)(GLint, GLfloat, GLfloat, GLfloat) = nullptr;
static void   (APIENTRY *p_glUniform4f)(GLint, GLfloat, GLfloat, GLfloat, GLfloat) = nullptr;
static void   (APIENTRY *p_glGenVertexArrays)(GLsizei, GLuint*) = nullptr;
static void   (APIENTRY *p_glBindVertexArray)(GLuint) = nullptr;

template <typename T>
static bool loadGL(T& fn, const char* name) {
    void* p = reinterpret_cast<void*>(wglGetProcAddress(name));
    fn = reinterpret_cast<T>(p);
    return fn != nullptr;
}

static bool initGLExtensions() {
    bool ok = true;
    ok &= loadGL(p_glCreateShader, "glCreateShader");
    ok &= loadGL(p_glShaderSource, "glShaderSource");
    ok &= loadGL(p_glCompileShader, "glCompileShader");
    ok &= loadGL(p_glGetShaderiv, "glGetShaderiv");
    ok &= loadGL(p_glGetShaderInfoLog, "glGetShaderInfoLog");
    ok &= loadGL(p_glDeleteShader, "glDeleteShader");
    ok &= loadGL(p_glCreateProgram, "glCreateProgram");
    ok &= loadGL(p_glAttachShader, "glAttachShader");
    ok &= loadGL(p_glLinkProgram, "glLinkProgram");
    ok &= loadGL(p_glGetProgramiv, "glGetProgramiv");
    ok &= loadGL(p_glGetProgramInfoLog, "glGetProgramInfoLog");
    ok &= loadGL(p_glDeleteProgram, "glDeleteProgram");
    ok &= loadGL(p_glUseProgram, "glUseProgram");
    ok &= loadGL(p_glGetUniformLocation, "glGetUniformLocation");
    ok &= loadGL(p_glUniform1f, "glUniform1f");
    ok &= loadGL(p_glUniform3f, "glUniform3f");
    ok &= loadGL(p_glUniform4f, "glUniform4f");
    loadGL(p_glGenVertexArrays, "glGenVertexArrays");
    loadGL(p_glBindVertexArray, "glBindVertexArray");
    return ok;
}

struct ShaderEntry {
    std::string id;
    std::string name;
    std::string file;
    int fps = 24;
    float speed = 0.8f;
};

static constexpr UINT WM_TRAYICON     = WM_USER + 42;
static constexpr UINT ID_TRAY_EXIT    = 9001;
static constexpr UINT ID_TRAY_PAUSE   = 9002;
static constexpr UINT ID_TRAY_NEXT    = 9003;
static constexpr UINT ID_TRAY_RANDOM  = 9004;
static constexpr UINT ID_SHADER_BASE  = 10000;

static HWND  g_hwnd      = nullptr;
static HWND  g_workerW   = nullptr;
static HDC   g_hdc       = nullptr;
static HGLRC g_hglrc     = nullptr;
static GLuint g_program  = 0;
static GLuint g_vao      = 0;
static GLint g_uRes      = -1;
static GLint g_uTime     = -1;
static GLint g_uMouse    = -1;

static int   g_width     = 1920;
static int   g_height    = 1080;
static int   g_targetFps = 24;
static float g_speed     = 0.8f;
static bool  g_paused    = false;
static bool  g_running   = true;
static float g_simTime   = 0.0f;
static int   g_activeIdx = 0;

static std::string g_baseDir;
static std::vector<ShaderEntry> g_shaders;
static NOTIFYICONDATAW g_nid{};

static std::string exeDirectory() {
    char buf[MAX_PATH]{};
    GetModuleFileNameA(nullptr, buf, MAX_PATH);
    std::string s(buf);
    auto pos = s.find_last_of("\\/");
    return pos == std::string::npos ? "." : s.substr(0, pos);
}

static std::string readTextFile(const std::string& path) {
    std::ifstream f(path, std::ios::binary);
    if (!f) return "";
    std::stringstream ss;
    ss << f.rdbuf();
    return ss.str();
}

static std::wstring utf8ToWide(const std::string& s) {
    if (s.empty()) return L"";
    int n = MultiByteToWideChar(CP_UTF8, 0, s.c_str(), (int)s.size(), nullptr, 0);
    std::wstring out(n, 0);
    MultiByteToWideChar(CP_UTF8, 0, s.c_str(), (int)s.size(), &out[0], n);
    return out;
}

// Lightweight parser for our clean vault.json manifest (zero external JSON libraries!)
static std::string extractJsonString(const std::string& obj, const std::string& key) {
    std::string pat = "\"" + key + "\"";
    auto p = obj.find(pat);
    if (p == std::string::npos) return "";
    p = obj.find(':', p + pat.size());
    if (p == std::string::npos) return "";
    p = obj.find('"', p + 1);
    if (p == std::string::npos) return "";
    std::string out;
    for (size_t i = p + 1; i < obj.size(); ++i) {
        if (obj[i] == '\\' && i + 1 < obj.size()) { out += obj[++i]; continue; }
        if (obj[i] == '"') break;
        out += obj[i];
    }
    return out;
}

static void loadManifest() {
    g_shaders.clear();
    std::string text = readTextFile(g_baseDir + "\\vault.json");
    if (text.empty()) {
        // Fallback: check parent folder when running from build/Release
        std::string alt = g_baseDir + "\\..\\vault.json";
        text = readTextFile(alt);
        if (!text.empty()) g_baseDir += "\\..";
    }
    if (text.empty()) return;

    auto arrPos = text.find("\"shaders\"");
    if (arrPos == std::string::npos) return;
    size_t pos = text.find('{', arrPos);
    while (pos != std::string::npos) {
        int depth = 0;
        size_t end = pos;
        for (; end < text.size(); ++end) {
            if (text[end] == '{') ++depth;
            else if (text[end] == '}') { if (--depth == 0) break; }
        }
        if (depth != 0) break;
        std::string obj = text.substr(pos, end - pos + 1);
        ShaderEntry e;
        e.id   = extractJsonString(obj, "id");
        e.name = extractJsonString(obj, "name");
        e.file = extractJsonString(obj, "file");
        if (!e.id.empty() && !e.file.empty()) {
            if (e.name.empty()) e.name = e.id;
            for (char& ch : e.file) if (ch == '/') ch = '\\';
            g_shaders.push_back(e);
        }
        pos = text.find('{', end + 1);
    }
}

// Find the hidden WorkerW window located right behind the desktop icons (Windows 10/11).
static BOOL CALLBACK enumFindWorkerW(HWND hwnd, LPARAM lParam) {
    HWND shellView = FindWindowExW(hwnd, nullptr, L"SHELLDLL_DefView", nullptr);
    if (shellView != nullptr) {
        HWND worker = FindWindowExW(nullptr, hwnd, L"WorkerW", nullptr);
        if (worker != nullptr) {
            *reinterpret_cast<HWND*>(lParam) = worker;
            return FALSE;
        }
    }
    return TRUE;
}

static HWND getDesktopWorkerW() {
    HWND progman = FindWindowW(L"Progman", nullptr);
    if (!progman) return nullptr;
    DWORD_PTR result = 0;
    SendMessageTimeoutW(progman, 0x052C, 0xD, 0x1, SMTO_NORMAL, 1000, &result);
    HWND worker = nullptr;
    EnumWindows(enumFindWorkerW, reinterpret_cast<LPARAM>(&worker));
    // Windows 11 24H2 fallback: attach directly under Progman if no sibling WorkerW exists
    return worker ? worker : progman;
}

static GLuint compileStage(GLenum type, const std::string& src) {
    GLuint sh = p_glCreateShader(type);
    const char* cstr = src.c_str();
    p_glShaderSource(sh, 1, &cstr, nullptr);
    p_glCompileShader(sh);
    GLint ok = 0;
    p_glGetShaderiv(sh, GL_COMPILE_STATUS, &ok);
    if (!ok) {
        char log[2048]{};
        p_glGetShaderInfoLog(sh, sizeof(log), nullptr, log);
        OutputDebugStringA(log);
        p_glDeleteShader(sh);
        return 0;
    }
    return sh;
}

static bool loadShaderFile(const std::string& fullPath) {
    std::string body = readTextFile(fullPath);
    if (body.empty()) return false;

    const std::string vsSrc =
        "#version 330 core\n"
        "const vec2 P[3] = vec2[3](vec2(-1.0,-1.0), vec2(3.0,-1.0), vec2(-1.0,3.0));\n"
        "void main() { gl_Position = vec4(P[gl_VertexID], 0.0, 1.0); }\n";

    // Compat wrapper so every Shadertoy GLSL shader compiles cleanly on Desktop OpenGL 3.3 Core
    const std::string fsSrc =
        "#version 330 core\n"
        "uniform vec3 iResolution;\n"
        "uniform float iTime;\n"
        "uniform vec4 iMouse;\n"
        "out vec4 _outColor;\n"
        + body +
        "\nvoid main() { mainImage(_outColor, gl_FragCoord.xy); }\n";

    GLuint vs = compileStage(GL_VERTEX_SHADER, vsSrc);
    GLuint fs = compileStage(GL_FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) {
        if (vs) p_glDeleteShader(vs);
        if (fs) p_glDeleteShader(fs);
        return false;
    }

    GLuint prog = p_glCreateProgram();
    p_glAttachShader(prog, vs);
    p_glAttachShader(prog, fs);
    p_glLinkProgram(prog);
    p_glDeleteShader(vs);
    p_glDeleteShader(fs);

    GLint ok = 0;
    p_glGetProgramiv(prog, GL_LINK_STATUS, &ok);
    if (!ok) {
        p_glDeleteProgram(prog);
        return false;
    }

    if (g_program) p_glDeleteProgram(g_program);
    g_program = prog;
    p_glUseProgram(g_program);
    g_uRes   = p_glGetUniformLocation(g_program, "iResolution");
    g_uTime  = p_glGetUniformLocation(g_program, "iTime");
    g_uMouse = p_glGetUniformLocation(g_program, "iMouse");
    return true;
}

static void selectShaderIndex(int idx) {
    if (g_shaders.empty()) return;
    g_activeIdx = (idx + (int)g_shaders.size()) % (int)g_shaders.size();
    const auto& s = g_shaders[g_activeIdx];
    loadShaderFile(g_baseDir + "\\" + s.file);
}

static void showTrayMenu(HWND hwnd) {
    POINT pt{};
    GetCursorPos(&pt);
    HMENU menu = CreatePopupMenu();

    AppendMenuW(menu, MF_STRING, ID_TRAY_PAUSE, g_paused ? L"▶ Reanudar" : L"⏸ Pausar");
    AppendMenuW(menu, MF_STRING, ID_TRAY_NEXT, L"⏭ Siguiente shader");
    AppendMenuW(menu, MF_STRING, ID_TRAY_RANDOM, L"🎲 Shader aleatorio");
    AppendMenuW(menu, MF_SEPARATOR, 0, nullptr);

    HMENU sub = CreatePopupMenu();
    for (size_t i = 0; i < g_shaders.size(); ++i) {
        UINT flags = MF_STRING | ((int)i == g_activeIdx ? MF_CHECKED : 0);
        std::wstring label = utf8ToWide(g_shaders[i].name);
        AppendMenuW(sub, flags, ID_SHADER_BASE + (UINT)i, label.c_str());
    }
    AppendMenuW(menu, MF_POPUP, reinterpret_cast<UINT_PTR>(sub), L"🖼 Elegir paisaje");
    AppendMenuW(menu, MF_SEPARATOR, 0, nullptr);
    AppendMenuW(menu, MF_STRING, ID_TRAY_EXIT, L"✕ Salir");

    SetForegroundWindow(hwnd);
    TrackPopupMenu(menu, TPM_BOTTOMALIGN | TPM_LEFTALIGN, pt.x, pt.y, 0, hwnd, nullptr);
    DestroyMenu(menu);
}

static LRESULT CALLBACK WndProc(HWND hwnd, UINT msg, WPARAM wp, LPARAM lp) {
    switch (msg) {
        case WM_TRAYICON:
            if (lp == WM_RBUTTONUP || lp == WM_CONTEXTMENU || lp == WM_LBUTTONDBLCLK) {
                showTrayMenu(hwnd);
            }
            return 0;
        case WM_COMMAND: {
            UINT id = LOWORD(wp);
            if (id == ID_TRAY_EXIT) {
                g_running = false;
                PostQuitMessage(0);
            } else if (id == ID_TRAY_PAUSE) {
                g_paused = !g_paused;
            } else if (id == ID_TRAY_NEXT) {
                selectShaderIndex(g_activeIdx + 1);
            } else if (id == ID_TRAY_RANDOM && !g_shaders.empty()) {
                selectShaderIndex((int)(GetTickCount64() % g_shaders.size()));
            } else if (id >= ID_SHADER_BASE && id < ID_SHADER_BASE + g_shaders.size()) {
                selectShaderIndex((int)(id - ID_SHADER_BASE));
            }
            return 0;
        }
        case WM_DESTROY:
            g_running = false;
            PostQuitMessage(0);
            return 0;
    }
    return DefWindowProcW(hwnd, msg, wp, lp);
}

int WINAPI WinMain(HINSTANCE hInst, HINSTANCE, LPSTR, int) {
    g_baseDir = exeDirectory();
    loadManifest();

    std::string initialShader = g_shaders.empty()
        ? (g_baseDir + "\\library\\moonlit-lighthouse-sea.frag")
        : (g_baseDir + "\\" + g_shaders[0].file);

    // Optional CLI args: --shader <path> --fps <n> --speed <f>
    int argc = 0;
    LPWSTR* argvW = CommandLineToArgvW(GetCommandLineW(), &argc);
    for (int i = 1; i + 1 < argc; ++i) {
        std::wstring arg = argvW[i];
        int len = WideCharToMultiByte(CP_UTF8, 0, argvW[i + 1], -1, nullptr, 0, nullptr, nullptr);
        std::string val(len > 0 ? len - 1 : 0, 0);
        if (len > 1) WideCharToMultiByte(CP_UTF8, 0, argvW[i + 1], -1, &val[0], len, nullptr, nullptr);
        if (arg == L"--shader") { initialShader = val; ++i; }
        else if (arg == L"--fps") { g_targetFps = (std::max)(10, (std::min)(60, atoi(val.c_str()))); ++i; }
        else if (arg == L"--speed") { g_speed = (float)atof(val.c_str()); ++i; }
    }
    if (argvW) LocalFree(argvW);

    g_workerW = getDesktopWorkerW();
    g_width   = GetSystemMetrics(SM_CXVIRTUALSCREEN);
    g_height  = GetSystemMetrics(SM_CYVIRTUALSCREEN);
    int vx    = GetSystemMetrics(SM_XVIRTUALSCREEN);
    int vy    = GetSystemMetrics(SM_YVIRTUALSCREEN);

    WNDCLASSEXW wc{};
    wc.cbSize = sizeof(wc);
    wc.style = CS_OWNDC;
    wc.lpfnWndProc = WndProc;
    wc.hInstance = hInst;
    wc.lpszClassName = L"PixelscapeWallpaperWnd";
    RegisterClassExW(&wc);

    g_hwnd = CreateWindowExW(
        WS_EX_TOOLWINDOW,
        wc.lpszClassName,
        L"Pixelscape",
        WS_POPUP | WS_VISIBLE,
        vx, vy, g_width, g_height,
        nullptr, nullptr, hInst, nullptr
    );
    if (!g_hwnd) return 1;

    if (g_workerW) {
        SetParent(g_hwnd, g_workerW);
        SetWindowPos(g_hwnd, HWND_BOTTOM, 0, 0, g_width, g_height, SWP_NOACTIVATE | SWP_SHOWWINDOW);
    }

    // Create OpenGL pixel format & context
    g_hdc = GetDC(g_hwnd);
    PIXELFORMATDESCRIPTOR pfd{};
    pfd.nSize = sizeof(pfd);
    pfd.nVersion = 1;
    pfd.dwFlags = PFD_DRAW_TO_WINDOW | PFD_SUPPORT_OPENGL | PFD_DOUBLEBUFFER;
    pfd.iPixelType = PFD_TYPE_RGBA;
    pfd.cColorBits = 32;
    int pf = ChoosePixelFormat(g_hdc, &pfd);
    SetPixelFormat(g_hdc, pf, &pfd);
    g_hglrc = wglCreateContext(g_hdc);
    wglMakeCurrent(g_hdc, g_hglrc);

    if (!initGLExtensions()) {
        MessageBoxW(nullptr, L"No se pudieron inicializar las extensiones OpenGL.", L"Pixelscape", MB_ICONERROR);
        return 1;
    }

    if (p_glGenVertexArrays && p_glBindVertexArray) {
        p_glGenVertexArrays(1, &g_vao);
        p_glBindVertexArray(g_vao);
    }

    loadShaderFile(initialShader);

    // Add System Tray icon
    g_nid.cbSize = sizeof(g_nid);
    g_nid.hWnd = g_hwnd;
    g_nid.uID = 1;
    g_nid.uFlags = NIF_ICON | NIF_MESSAGE | NIF_TIP;
    g_nid.uCallbackMessage = WM_TRAYICON;
    g_nid.hIcon = LoadIconW(nullptr, reinterpret_cast<LPCWSTR>(IDI_APPLICATION));
    wcscpy_s(g_nid.szTip, L"Pixelscape — Live Wallpaper (clic derecho)");
    Shell_NotifyIconW(NIM_ADD, &g_nid);

    auto prev = std::chrono::steady_clock::now();
    MSG msg{};
    while (g_running) {
        while (PeekMessageW(&msg, nullptr, 0, 0, PM_REMOVE)) {
            if (msg.message == WM_QUIT) { g_running = false; break; }
            TranslateMessage(&msg);
            DispatchMessageW(&msg);
        }
        if (!g_running) break;

        auto now = std::chrono::steady_clock::now();
        float dt = std::chrono::duration<float>(now - prev).count();
        prev = now;

        if (!g_paused && g_program) {
            g_simTime += dt * g_speed;
            POINT cursor{};
            GetCursorPos(&cursor);
            float my = (float)(g_height - cursor.y);

            glViewport(0, 0, g_width, g_height);
            p_glUseProgram(g_program);
            if (g_uRes >= 0)   p_glUniform3f(g_uRes, (float)g_width, (float)g_height, 1.0f);
            if (g_uTime >= 0)  p_glUniform1f(g_uTime, g_simTime);
            if (g_uMouse >= 0) p_glUniform4f(g_uMouse, (float)cursor.x, my, 0.0f, 0.0f);
            glDrawArrays(GL_TRIANGLES, 0, 3);
            SwapBuffers(g_hdc);
        }

        int frameMs = 1000 / (std::max)(10, g_targetFps);
        Sleep((DWORD)frameMs);
    }

    Shell_NotifyIconW(NIM_DELETE, &g_nid);
    if (g_program) p_glDeleteProgram(g_program);
    if (g_hglrc) { wglMakeCurrent(nullptr, nullptr); wglDeleteContext(g_hglrc); }
    if (g_hdc) ReleaseDC(g_hwnd, g_hdc);
    return 0;
}

#else
int main() { return 0; }
#endif
