from playwright.sync_api import sync_playwright
from pathlib import Path
import os
import re
base="http://127.0.0.1:5088"
screenshot_dir=Path(os.environ.get("FSI_SCREENSHOTS","/tmp/fsi-browser"));screenshot_dir.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),headless=True,args=["--no-sandbox"])
 for role,path,marker in [("admin","/admin/dashboard","Espace administrateur"),("student","/student/dashboard","Étudiant"),("supervisor","/encadreur/dashboard/","Encadreur"),("responsable","/responsable/dashboard","Espace Responsable")]:
  ctx=browser.new_context(viewport={"width":1280,"height":900})
  page=ctx.new_page()
  errors=[]
  api_errors=[]
  asset_errors=[]
  page.on("pageerror",lambda e:errors.append(str(e)))
  page.on("response",lambda r:api_errors.append((r.status,r.url)) if "/api/" in r.url and r.status>=500 else None)
  page.on("response",lambda r:asset_errors.append((r.status,r.url)) if r.request.resource_type in ("stylesheet","script") and r.status>=400 else None)
  page.goto(base+"/login")
  page.locator("input[type=email]").fill(role+"@example.test")
  page.locator("input[type=password]").fill("FixturePassword123!")
  page.locator("form button[type=submit],form button").last.click() if page.locator("form button[type=submit]").count()==0 else page.locator("form button[type=submit]").click()
  page.wait_for_url(base+path,timeout=15000,wait_until="commit")
  page.wait_for_load_state("domcontentloaded")
  page.wait_for_timeout(1200)
  print(role,page.url,page.locator("body").inner_text()[:180].replace("\n"," | "), "JS_ERRORS",errors,flush=True)
  page.screenshot(path=str(screenshot_dir/f"{role}.png"))
  assert marker.lower() in page.locator("body").inner_text().lower(),(role,page.locator("body").inner_text())
  assert not errors,errors
  if role=="responsable":
   page.goto(base+"/profile");page.wait_for_timeout(600);assert not errors,errors
  if role=="supervisor":
   assert page.evaluate("Array.from(document.querySelectorAll('.flex')).some(e=>getComputedStyle(e).display==='flex')"),"Supervisor Tailwind styles missing"
   page.get_by_role("link",name=re.compile("^(Students|Étudiants)$")).click();page.wait_for_timeout(800);assert "/encadreur/students" in page.url
  if role=="student":
   page.locator(".sidebar-logout-btn").click()
   page.wait_for_url(base+"/login",timeout=10000)
   assert page.request.get(base+"/api/auth/me").status==401
  assert not api_errors,api_errors
  assert not asset_errors,asset_errors
  ctx.close()
 # Shared public localization and RTL/dark preference
 ctx=browser.new_context(); page=ctx.new_page();page.goto(base+"/login")
 page.locator("select[aria-label=Language]").select_option("ar")
 page.wait_for_timeout(300)
 assert page.locator("html").get_attribute("dir")=="rtl"
 page.locator("button[aria-label=Theme]").click()
 assert page.locator("html").get_attribute("data-theme")=="dark"
 page.goto(base+"/register");page.wait_for_timeout(300)
 assert page.locator("html").get_attribute("dir")=="rtl"
 assert page.locator("input").count()>=4
 print("Arabic RTL, dark preference and registration form passed.",flush=True)
 ctx.close();browser.close()
