"""Run after npm start. Install with pip install playwright; playwright install chromium."""
import os
import base64
import tempfile
from playwright.sync_api import sync_playwright
SIZES = [(320,568),(375,667),(390,844),(430,932),(768,1024),(1024,768),(1366,768),(1920,1080),(844,390)]
with sync_playwright() as p:
    opts={"args":["--no-sandbox"]}
    if os.environ.get("CHROMIUM_PATH"):
        opts["executable_path"]=os.environ["CHROMIUM_PATH"]
    browser=p.chromium.launch(**opts)
    for w,h in SIZES:
        page=browser.new_page(viewport={"width":w,"height":h},reduced_motion="reduce")
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.goto("http://127.0.0.1:5173/")
        page.locator("h1").wait_for()
        assert page.locator(".summary .metrics>div").count()==4
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), (w,h,"overflow")
        if w<768:
            assert page.locator(".map-rail").is_visible()
            assert page.locator(".mobile-score .rating").first.is_visible()
            page.locator(".map-rail button").nth(1).click()
        for route in ["agent/Omen","notes","workshop","profile","gallery"]:
            page.goto("http://127.0.0.1:5173/#"+route)
            page.wait_for_timeout(300)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), (w,h,route)
        if w==390:
            page.goto("http://127.0.0.1:5173/#notes")
            page.get_by_role("button",name="Создать").click()
            page.get_by_label("Название").fill("Тест заметки")
            page.get_by_label("Заметка").fill("Локальная запись")
            page.get_by_role("button",name="Сохранить",exact=True).click()
            page.get_by_text("Тест заметки",exact=True).wait_for()
            page.reload()
            page.get_by_text("Тест заметки",exact=True).wait_for()
            page.goto("http://127.0.0.1:5173/#workshop")
            page.get_by_role("button",name="Добавить",exact=True).click()
            page.get_by_label("Название").fill("Тест раскидки")
            page.get_by_label("Агент").select_option("Omen")
            page.get_by_label("Карта").select_option("Bind")
            page.get_by_label("Точка / участок").fill("A Main")
            page.get_by_label("Способность").fill("Smoke")
            page.get_by_label("Описание").fill("Описание")
            page.get_by_label("Инструкция по шагам").fill("Установить дым")
            png=base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRygAAAAASUVORK5CYII=")
            page.locator('input[type="file"]').set_input_files({"name":"test.png","mimeType":"image/png","buffer":png})
            page.get_by_text("test.png",exact=True).wait_for()
            page.get_by_role("button",name="Сохранить",exact=True).click()
            page.get_by_text("Тест раскидки",exact=True).wait_for()
            page.reload()
            page.get_by_text("Тест раскидки",exact=True).wait_for()
        assert not errors, (w,h,errors)
        print(w,h,"OK")
        page.close()
    browser.close()
