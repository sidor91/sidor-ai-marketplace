const URL_PATTERN = /\b([a-z][a-z\d+.-]*:\/\/)([^\s/?#"'<>]*@)?([^\s?#"'<>]*)(\?[^\s#"'<>]*)?(#[^\s"'<>]*)?/gi;
/** `-H "Name: value"` or `--header Name:value`. */
const HEADER_PATTERN = /((?:^|\s)(?:-H|--header)[\s=]*)(?:(["'])([\w-]+:\s*)(.*?)\2|([\w-]+:)(\S+))/gs;
/** Characters that show nothing or change the order of the others, so a command could look like another one. */
const INVISIBLE = /(?![\n\t])[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;

/** A command or an address as the page shows it: without secrets and without hidden characters. */
export function forDisplay(text: string): string {
  return withoutSecrets(text).replace(INVISIBLE, (character) => `\\u{${character.codePointAt(0)?.toString(16)}}`);
}

/**
 * Logins and passwords in addresses, the values of query parameters and of headers
 * become "…": they may be secrets. Names, references to variables and nested commands stay.
 */
export function withoutSecrets(text: string): string {
  return text
    .replace(URL_PATTERN, (_, scheme: string, login = "", place: string, query = "", hash = "") =>
      [
        scheme,
        login && `${login.slice(0, -1).split(":").map(mask).join(":")}@`,
        place,
        query && `?${query.slice(1).split("&").map(maskParameter).join("&")}`,
        hash && `#${mask(hash.slice(1))}`,
      ].join(""),
    )
    .replace(HEADER_PATTERN, (_, flag: string, quote = "", quotedName, quotedValue, name, value) =>
      `${flag}${quote}${quotedName ?? name}${mask(quotedValue ?? value)}${quote}`,
    );
}

function maskParameter(parameter: string): string {
  const [name = "", ...value] = parameter.split("=");
  return value.length === 0 ? mask(name) : `${name}=${mask(value.join("="))}`;
}

function mask(value: string): string {
  // A nested command is executed, so it must be seen.
  if (value === "" || /\$\(|`/.test(value)) return value;
  // `${NAME:-default}` loses the default.
  return value.replace(/\$\{([\w.]+)[^}]*\}|\$\w+|(?:[^$]|\$(?![\w{]))+/g, (part, name?: string) => {
    if (name !== undefined) return `\${${name}}`;
    return /^\$\w/.test(part) ? part : "…";
  });
}
