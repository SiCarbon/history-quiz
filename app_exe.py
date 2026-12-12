# -*- coding: utf-8 -*-
"""历史选择题答题器 · 桌面版启动器"""
import os
import sys
import shutil
import ctypes
import pathlib
import webbrowser

APP_NAME = "历史选择题答题器"

# 高分屏下避免 WebView2 二次放大导致界面被裁切
os.environ.setdefault("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS", "--force-device-scale-factor=1")


def screen_dip():
    try:
        u = ctypes.windll.user32
        return u.GetSystemMetrics(0), u.GetSystemMetrics(1)
    except Exception:
        return 1280, 800


def resource_html():
    base = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base, APP_NAME + ".html")


def stable_html():
    root = os.path.join(os.environ.get("LOCALAPPDATA", os.path.expanduser("~")), "HistoryQuiz")
    os.makedirs(root, exist_ok=True)
    dst = os.path.join(root, "app.html")
    src = resource_html()
    try:
        shutil.copyfile(src, dst)
    except Exception:
        if not os.path.exists(dst):
            raise
    return dst


def main():
    html = stable_html()
    url = pathlib.Path(html).as_uri()
    try:
        import webview
        win = webview.create_window(
            APP_NAME,
            url=url,
            width=1280,
            height=800,
            min_size=(640, 480),
            maximized=False,
            text_select=True,
        )

        def fit_window():
            """按显示器实际工作区调整窗口，兼容高分屏缩放。"""
            try:
                if not hasattr(win, "resize"):
                    return
                import ctypes
                from ctypes import wintypes
                u = ctypes.windll.user32
                try:
                    scale = ctypes.windll.shcore.GetScaleFactorForDevice(0) / 100.0
                except Exception:
                    scale = 1.0
                if not scale or scale <= 0:
                    scale = 1.0
                sw, sh = u.GetSystemMetrics(0) / scale, u.GetSystemMetrics(1) / scale
                rc = wintypes.RECT()
                if sw < 400 or sh < 300:
                    return
                w = min(sw - 24, max(1000, int(sw * 0.94)))
                h = min(sh - 24, max(620, int(sh * 0.94)))
                win.resize(w, h)
                if hasattr(win, "move"):
                    win.move(rc.left + (sw - w) // 2, rc.top + (sh - h) // 2)
            except Exception:
                pass

        webview.start(fit_window)
        webview.start()
    except Exception:
        webbrowser.open(url)


if __name__ == "__main__":
    main()
