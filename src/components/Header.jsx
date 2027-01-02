import { Link, useParams, useLocation } from "react-router-dom";
import { useState, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { socialLinkButtons } from "../utils/socialLinkButtons";
import { getCanonicalUrl } from "../utils/canonicalUrl";
import { buildCompanyQuery, withQuery } from "../utils/url";
import { computeTitle, TITLE_UPDATE_EVENT } from "../hooks/usePageTitle";
import LanguageSwitcher from "./LanguageSwitcher";
import LastDataUpdate from "./LastDataUpdate";
import Icon from "./Icon";

export default function Header() {
  const { t, i18n } = useTranslation();
  const { lang } = useParams();
  const location = useLocation();
  const currentLang =
    lang === "mk" || lang === "en" ? lang : i18n.language || "mk";
  const [titleOverride, setTitleOverride] = useState(null);

  const pageTitle = useMemo(
    () => titleOverride ?? computeTitle(location, t),
    [titleOverride, location, t]
  );

  useEffect(() => {
    const handleTitleUpdate = (e) => {
      setTitleOverride(e.detail.title);
    };
    window.addEventListener(TITLE_UPDATE_EVENT, handleTitleUpdate);
    return () =>
      window.removeEventListener(TITLE_UPDATE_EVENT, handleTitleUpdate);
  }, []);

  const shareUrl = useMemo(() => getCanonicalUrl(location), [location]);

  const socialLinks = useMemo(
    () => socialLinkButtons(pageTitle, shareUrl),
    [pageTitle, shareUrl]
  );

  const homePath = withQuery(
    `/${currentLang}/`,
    buildCompanyQuery(location.search),
  );

  return (
    <>
      <div className="bg-hero py-4 text-light">
        <header className="container">
          <div className="row">
            <div className="col-xl-9 col-xxl-8">
              <p className="h3 pt-xxl-3 mb-3 mb-md-2">
                <Link
                  className="link-light link-underline link-underline-opacity-50 gap-0 gap-sm-3 link-offset-1"
                  to={homePath}
                >
                  {t("app.title")}
                </Link>
              </p>
              <p className="d-none d-md-block lead">
                {t("app.description")}{" "}
                <a
                  className="link-light"
                  target="_blank"
                  href="https://finance.gov.mk/mk-MK/oblasti/javni-pretprijatija-i-trgovski-drustva-vo-drzavna-sopstvenost"
                >
                  {t("app.ministry")}
                </a>
                .
              </p>
              <LastDataUpdate />
            </div>
            <div className="col-xl-3 col-xxl-4">
              <div className="hstack justify-content-between justify-content-xl-end gap-3">
                <LanguageSwitcher />
                {socialLinks.length ? (
                  <ul className="nav justify-content-end">
                    {socialLinks.map((icon, key) => (
                      <li key={key} className="nav-item">
                        <a
                          title={t("header.shareOn", { title: icon.title })}
                          href={icon.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="nav-link link-light"
                        >
                          <Icon name={icon.icon} />
                          <span className="visually-hidden">
                            {t("header.shareOn", { title: icon.title })}
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </div>
          </div>
        </header>
      </div>
    </>
  );
}
