"""Exercise the local static MStar demo only. No legacy server, external API, or credentials."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
BASE=os.getenv("BASE_URL","http://127.0.0.1:4179/").rstrip("/")+"/"
SHOTS=Path(os.getenv("SCREENSHOT_DIR","/tmp/mstar-demo-shots"))
SHOTS.mkdir(parents=True,exist_ok=True)
ROUTES={"painel":"Visão geral","estoque":"Estoque","cadastro":"Cadastro de produtos","entrada":"Registrar entrada","saida":"Registrar saída","movimentos":"Movimentações","relatorios":"Relatórios","inexistente":"Página não encontrada"}
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH","/usr/bin/chromium"),args=["--no-sandbox"])
    context=browser.new_context(viewport={"width":1440,"height":900}, reduced_motion="reduce",accept_downloads=True)
    page=context.new_page()
    errors=[];requests=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.on("request",lambda request:requests.append(request.url))
    def go(route):
        page.goto(BASE+"#/"+route);expect(page.get_by_role("heading",level=1)).to_have_text(ROUTES[route])
    go("painel")
    expect(page.get_by_text("2 alertas")).to_be_visible()
    page.screenshot(path=SHOTS/"dashboard-desktop.png",full_page=True)
    go("estoque");page.get_by_label("Buscar produto").fill("fita")
    expect(page.get_by_text("1 resultado(s)")).to_be_visible()
    expect(page.get_by_role("row").filter(has_text="Fita gomada")).to_contain_text("Baixo")
    page.get_by_label("Buscar produto").fill("inexistente")
    expect(page.get_by_text("Nenhum produto corresponde à busca.")).to_be_visible()
    page.get_by_label("Buscar produto").fill("")
    page.get_by_label("Nível de saldo").select_option("alerta")
    expect(page.get_by_text("2 resultado(s)")).to_be_visible()
    go("entrada");page.get_by_label("Produto",exact=True).select_option("MS-0103")
    page.get_by_label("Quantidade (unidades)").fill("20")
    page.get_by_role("button",name="Confirmar entrada simulada").click()
    expect(page.get_by_role("status")).to_contain_text("Novo saldo: 26")
    go("saida");page.get_by_label("Produto",exact=True).select_option("MS-0103")
    page.get_by_label("Quantidade (unidades)").fill("27")
    page.get_by_role("button",name="Confirmar saída simulada").click()
    expect(page.get_by_role("alert")).to_contain_text("Saldo insuficiente")
    page.get_by_label("Quantidade (unidades)").fill("5")
    page.get_by_role("button",name="Confirmar saída simulada").click()
    expect(page.get_by_role("status")).to_contain_text("Novo saldo: 21")
    go("cadastro");card=page.locator(".product-card").filter(has_text="Bolsa reutilizável")
    card.get_by_role("button",name="Cadastrar produto").click()
    expect(card.get_by_role("button",name="Cadastrado")).to_be_disabled()
    page.reload();expect(card.get_by_role("button",name="Cadastrado")).to_be_disabled()
    go("movimentos");page.get_by_label("Buscar movimentação").fill("MOV-014")
    expect(page.get_by_role("row").filter(has_text="MOV-014")).to_contain_text("Fita gomada")
    go("relatorios");page.get_by_label("Período de análise").select_option("2026-11")
    expect(page.locator(".metric").first).to_contain_text("39")
    with page.expect_download() as result:
        page.get_by_role("button",name="Exportar CSV fictício").click()
    data=result.value.path().read_text(encoding="utf-8-sig")
    assert "MOV-001" in data and "MOV-014" not in data and "Movimento;Data;SKU" in data
    page.get_by_label("Período de análise").select_option("2026-12")
    page.screenshot(path=SHOTS/"report-desktop.png",full_page=True)
    for width in (1440,768,375):
        page.set_viewport_size({"width":width,"height":900})
        for name in ROUTES:
            go(name)
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),(width,name)
            assert page.locator("img,video,audio,iframe").count()==0
            if width==375 and name in ("painel","estoque","entrada","relatorios"):
                page.screenshot(path=SHOTS/f"{name}-mobile.png",full_page=True)
    go("painel");page.get_by_role("button",name="Menu",exact=True).click()
    expect(page.get_by_role("navigation",name="Navegação principal")).to_be_visible()
    page.get_by_role("navigation").get_by_role("link",name="Estoque",exact=True).click()
    expect(page.get_by_role("heading",level=1)).to_have_text("Estoque")
    page.get_by_role("button",name="Menu",exact=True).click()
    page.get_by_role("button",name="Restaurar cenário").click()
    expect(page.get_by_role("dialog")).to_be_visible()
    page.get_by_role("button",name="Restaurar",exact=True).click()
    expect(page.get_by_role("heading",level=1)).to_have_text("Visão geral")
    expect(page.get_by_text("2 alertas")).to_be_visible()
    assert not errors,errors
    assert all(u.startswith(BASE) or u.startswith("blob:") for u in requests),requests
    browser.close()
print("24 route/viewport checks, inventory filters, valid/invalid movements, catalog registration, persistence, reporting/export, reset and no external requests: OK")
