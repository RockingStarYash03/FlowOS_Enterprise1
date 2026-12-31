"""Browser smoke for local public product discovery; never needs V4 data or credentials."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

ORIGIN=os.environ.get("FLOWOS_DISCOVERY_ORIGIN","http://127.0.0.1:3100")
def run():
    results={}
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or None,args=["--no-sandbox","--autoplay-policy=no-user-gesture-required"])
        desktop=browser.new_page(viewport={"width":1440,"height":900})
        errors=[];desktop.on("pageerror",lambda err:errors.append(str(err)))
        desktop.goto(ORIGIN+"/pricing",wait_until="networkidle")
        desktop.get_by_role("navigation",name="Primary",exact=True).get_by_role("link",name="Home",exact=True).click()
        desktop.wait_for_url(ORIGIN+"/")
        assert desktop.get_by_role("heading",level=1).inner_text().startswith("Intelligence,")
        assert desktop.locator('nav[aria-label="Primary"] a[aria-current="page"]').inner_text()=="Home"
        results["home_returns_to_original_hero"]=True
        desktop.get_by_role("button",name="Platform",exact=True).click()
        assert desktop.locator("#aurora-mega-panel").is_visible()
        desktop.keyboard.press("Escape")
        assert desktop.locator("#aurora-mega-panel").count()==0
        results["desktop_mega_and_escape"]=True
        desktop.get_by_role("navigation",name="Primary",exact=True).get_by_role("link",name="Product films").click()
        desktop.wait_for_url(ORIGIN+"/films")
        desktop.get_by_role("button",name="Play Intelligence in focus").click()
        desktop.wait_for_function("document.querySelector('video').currentTime > 0.1",timeout=15000)
        first=desktop.locator("video").nth(0)
        assert first.evaluate("v=>v.duration")>=59.9
        desktop.get_by_role("button",name="Play Confidence by design").click()
        desktop.wait_for_function("document.querySelectorAll('video')[1].currentTime > 0.1",timeout=15000)
        assert first.evaluate("v=>v.paused")
        assert desktop.locator("video").nth(1).evaluate("v=>v.duration")>=59.9
        results["both_mp4_play_and_pause_previous"]=True
        desktop.locator("video").nth(1).evaluate("v=>v.pause()")
        desktop.get_by_text("Read film transcript",exact=True).first.click()
        assert desktop.get_by_text("Research, brought together.",exact=False).first.is_visible()
        results["accessible_transcript"]=True
        desktop.get_by_role("navigation",name="Primary",exact=True).get_by_role("link",name="Home",exact=True).click()
        desktop.wait_for_url(ORIGIN+"/")
        desktop.get_by_role("button",name="Verify the inputs",exact=False).click()
        assert desktop.get_by_role("heading",name="Know exactly what the model sees.").is_visible()
        desktop.get_by_text("Is FlowOS an automated trading platform?",exact=True).click()
        assert desktop.get_by_text("No. FlowOS is a quantitative research and model governance environment.",exact=False).is_visible()
        results["guided_workflow_and_faq"]=True
        assert desktop.evaluate("document.documentElement.scrollWidth <= innerWidth")
        results["desktop_no_overflow"]=True
        assert not errors,errors
        results["no_page_errors"]=True
        for width in (1280,1181,1180,768,390):
            page=browser.new_page(viewport={"width":width,"height":844})
            page.goto(ORIGIN+"/",wait_until="networkidle")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),f"overflow {width}"
            if width<=1180:
                page.get_by_role("button",name="Open navigation menu").click()
                page.get_by_role("navigation",name="Mobile primary").get_by_role("link",name="Product films").click()
                page.wait_for_url(ORIGIN+"/films")
                assert page.get_by_role("button",name="Open navigation menu").is_visible()
                page.get_by_role("button",name="Open navigation menu").click()
                page.get_by_role("navigation",name="Mobile primary").get_by_role("link",name="Home",exact=True).click()
                page.wait_for_url(ORIGIN+"/")
                assert page.get_by_role("heading",level=1).inner_text().startswith("Intelligence,")
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.close()
        results["responsive_widths"]=[1280,1181,1180,768,390]
        screenshot_dir=os.environ.get("FLOWOS_DISCOVERY_SCREENSHOTS")
        if screenshot_dir:
            folder=Path(screenshot_dir);folder.mkdir(parents=True,exist_ok=True)
            desktop.goto(ORIGIN+"/",wait_until="networkidle")
            desktop.screenshot(path=folder/"home.png")
            desktop.locator("#product-films").screenshot(path=folder/"films.png")
            desktop.locator("#guided-evaluation").screenshot(path=folder/"workflow.png")
            desktop.get_by_role("button",name="Platform",exact=True).click()
            desktop.screenshot(path=folder/"mega.png")
            mobile=browser.new_page(viewport={"width":390,"height":844})
            mobile.goto(ORIGIN+"/films",wait_until="networkidle")
            mobile.screenshot(path=folder/"mobile-films.png",full_page=True)
        browser.close()
    return results
if __name__=="__main__":
    print(json.dumps(run(),indent=2))
