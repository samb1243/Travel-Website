import { cleanCustomColors, customColorsCss } from "@/lib/colors";
import { getDisplayPrefs, getUserPrefs } from "@/server/prefs";
import { ColorsCache } from "@/components/colors-cache";
import { DisplayPrefsSync } from "@/components/display-prefs";

/**
 * The signed-in person's own colour coding, as CSS variables over the defaults.
 * The values are checked "#rrggbb" colours and known keys only, so nothing
 * else can get into the CSS. Also hands their time and unit choices to the page.
 */
export async function UserColors() {
  const [row, display] = await Promise.all([getUserPrefs(), getDisplayPrefs()]);
  const css = customColorsCss(cleanCustomColors(row?.colors));
  return (
    <>
      {css ? <style id="user-colors" dangerouslySetInnerHTML={{ __html: css }} /> : null}
      <ColorsCache css={css} />
      <DisplayPrefsSync prefs={display} />
    </>
  );
}
