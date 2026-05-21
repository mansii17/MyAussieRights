import json
import time
from pathlib import Path
from playwright.sync_api import sync_playwright


def scrape_page(url: str) -> str:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        )
        page = context.new_page()
        try:
            # Use domcontentloaded instead of networkidle — faster, more reliable
            page.goto(url, timeout=60000, wait_until="domcontentloaded")
            time.sleep(3)  # Wait for any dynamic content

            # Dismiss any popups/dialogs
            try:
                page.keyboard.press("Escape")
                # Try common cookie/popup button selectors
                for selector in ["button:has-text('Accept')", "button:has-text('Close')", 
                                 "button:has-text('Dismiss')", "[aria-label='Close']"]:
                    if page.query_selector(selector):
                        page.click(selector)
                        break
            except:
                pass

            # Remove nav, footer, scripts
            page.evaluate("""
                ['nav', 'footer', 'header', 'aside', 'script', 'style', 
                 '.cookie-banner', '.popup', '.modal'].forEach(tag => {
                    document.querySelectorAll(tag).forEach(el => el.remove())
                })
            """)

            # Try multiple content selectors
            content = ""
            for selector in ["main", "article", "#content", ".content", "body"]:
                el = page.query_selector(selector)
                if el:
                    content = el.inner_text()
                    if len(content) > 500:  # Only accept if substantial content
                        break

            lines = [line.strip() for line in content.splitlines() if line.strip()]
            return "\n".join(lines)

        except Exception as e:
            print(f"  ✗ Failed: {url}: {e}")
            return ""
        finally:
            browser.close()


def run():
    sources_path = Path("data/sources.json")
    output_dir = Path("data/scraped")
    output_dir.mkdir(exist_ok=True)

    with open(sources_path) as f:
        sources = json.load(f)

    print(f"Scraping {len(sources)} sources...\n")

    for source in sources:
        out_file = output_dir / f"{source['id']}.json"

        if out_file.exists():
            print(f"  ✓ Already scraped: {source['id']}")
            continue

        print(f"  → Scraping: {source['name']}")
        content = scrape_page(source["url"])

        if content:
            result = {
                "id": source["id"],
                "name": source["name"],
                "url": source["url"],
                "category": source["category"],
                "tags": source["tags"],
                "content": content
            }
            with open(out_file, "w", encoding="utf-8") as f:
                json.dump(result, f, indent=2, ensure_ascii=False)
            print(f"  ✓ Saved {len(content)} chars")
        else:
            print(f"  ✗ No content — will need manual content")

        time.sleep(2)

    print(f"\nDone. Check data/scraped/")
    print(f"Files saved: {len(list(output_dir.glob('*.json')))}/12")


if __name__ == "__main__":
    run()