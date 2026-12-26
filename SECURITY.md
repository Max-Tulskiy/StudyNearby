English · [Русский](SECURITY.ru.md)

# Security policy

## Reporting a vulnerability

Please report it privately: open the **Security** tab of this repository and choose
**Report a vulnerability**. Do not open a public issue or pull request for it.

Say what is affected, how to reproduce it and what an attacker gains. Use made-up coordinates,
scores and other data. If you came across somebody's real data, do not copy or share it; tell us
where you saw it.

Fixes go into the latest release only.

## What matters most

The site is used by school students, so these come first:

- a student's coordinates, scores or questionnaire answers reaching the server's logs or database,
  or another person;
- wrong admission data shown as real: tampering with the catalogue or with a release;
- SQL injection, cross-site scripting, access to hidden records or to the server;
- secrets in the repository, the images or the CI logs;
- a single request, or a few, that make the site unavailable.

By design, and so not vulnerabilities in themselves: the catalogue is public and needs no account;
the server keeps a request log for 7 days, as the site's privacy page says; the Yandex Maps key is
visible in the browser.

## Testing

Test on your own copy: `make seed-db` loads a sample database (see the [README](README.md)).
Please do not run scanners, load tests or brute force against the live site, and do not try to reach
other people's data. Vulnerabilities in third-party services, such as Yandex Maps or GitHub, should
be reported to their owners.
