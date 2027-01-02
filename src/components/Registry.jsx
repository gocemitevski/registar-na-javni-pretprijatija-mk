import { useEffect, useMemo, useCallback, useRef } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useData } from "../hooks/useData";
import { formatDecimalNumber, sumDecimalNumbers } from "../utils/decimalNumbers";
import { MONEY_SHEET_COLUMNS } from "../utils/columns";
import { buildQuery, URL_NORMALIZATION_STATE, sortByField, DEFAULT_SORTING, DEFAULT_ORDER, ASCENDING_ORDER, parseSortingParam, parseOrderParam, withQuery } from "../utils/url";
import { useUrlParams } from "../hooks/useUrlParams";
import Cards from "./Cards";
import DataErrorView from "./DataErrorView";
import Loading from "./Loading";
import Navbar from "./Navbar";

function Registry() {
  const { t } = useTranslation();
  const { lang } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const isNavigating = useRef(false);
  const { pretprijatija, allMoney, availableYears, loading, hasError, errorInfo, retry } = useData();

  const currentLang = lang || "mk";

  const getQuarters = useCallback(
    (year) => [
      ...new Set([
        0,
        ...(allMoney[year] || []).map((item) => item[MONEY_SHEET_COLUMNS.QUARTER]),
      ]),
    ].sort((a, b) => a - b),
    [allMoney],
  );

  const { selectedYear, selectedQuarter } = useUrlParams(availableYears, getQuarters);

  const money = useMemo(() => {
    return allMoney[selectedYear] || [];
  }, [selectedYear, allMoney]);

  const selectedSorting = useMemo(() => parseSortingParam(location.search), [location.search]);
  const selectedOrder = useMemo(() => parseOrderParam(location.search), [location.search]);

  const direction = selectedOrder === ASCENDING_ORDER ? 1 : -1;

  useEffect(() => {
    if (!availableYears.length) return;
    if (isNavigating.current) {
      isNavigating.current = false;
      return;
    }

    const query = buildQuery(
      selectedYear,
      selectedQuarter,
      selectedSorting,
      selectedOrder,
      location.search,
      availableYears[0],
    );
    const targetPath = withQuery(`/${currentLang}/registry/`, query);
    const currentPath = location.pathname + location.search;

    if (currentPath !== targetPath) {
      isNavigating.current = true;
      navigate(targetPath, { replace: true, state: URL_NORMALIZATION_STATE });
    }
  }, [currentLang, selectedYear, selectedQuarter, selectedSorting, selectedOrder, navigate, location.pathname, location.search, availableYears]);

  const companiesInSheet = useMemo(() => {
    const filteredByQuarter = selectedQuarter !== 0
      ? money.filter((item) => item[MONEY_SHEET_COLUMNS.QUARTER] === selectedQuarter)
      : money;

    const companies = [...new Set(filteredByQuarter.map((item) => item[MONEY_SHEET_COLUMNS.NAME]))].map((el) =>
      pretprijatija.find((c) => el === c[MONEY_SHEET_COLUMNS.NAME]),
    );

    if (selectedSorting === DEFAULT_SORTING && selectedOrder === DEFAULT_ORDER) {
      return companies;
    }

    if (selectedSorting === DEFAULT_SORTING) {
      return sortByField(companies, (c) => {
        const companyMoney = filteredByQuarter.find((m) => m[MONEY_SHEET_COLUMNS.NAME] === c?.[MONEY_SHEET_COLUMNS.NAME]);
        return companyMoney?.[MONEY_SHEET_COLUMNS.ID] || 0;
      }, direction);
    }

    const getCompanyValue = (companyName) => {
      const companyMoney = filteredByQuarter.filter((m) => m[MONEY_SHEET_COLUMNS.NAME] === companyName);
      const fieldMap = {
        income: sumDecimalNumbers(companyMoney.map((m) => m[MONEY_SHEET_COLUMNS.INCOME])),
        expenses: sumDecimalNumbers(companyMoney.map((m) => m[MONEY_SHEET_COLUMNS.EXPENSES])),
        "financial-result": sumDecimalNumbers(companyMoney.map((m) => m[MONEY_SHEET_COLUMNS.FINANCIAL_RESULT])),
      };
      return fieldMap[selectedSorting] || 0;
    };

    return sortByField(companies, (c) => getCompanyValue(c?.[MONEY_SHEET_COLUMNS.NAME]), direction);
  }, [money, pretprijatija, selectedQuarter, selectedSorting, selectedOrder, direction]);

  const filteredMoney = useMemo(() => {
    let result = selectedQuarter !== 0
      ? money.filter((item) => item[MONEY_SHEET_COLUMNS.QUARTER] === selectedQuarter)
      : money;

    if (selectedSorting === DEFAULT_SORTING && selectedOrder === DEFAULT_ORDER) {
      return result;
    }

    if (selectedSorting === DEFAULT_SORTING) {
      return sortByField(result, (item) => item[MONEY_SHEET_COLUMNS.ID], direction);
    }

    return sortByField(result, (item) => {
      const fieldMap = {
        id: item[MONEY_SHEET_COLUMNS.ID],
        income: formatDecimalNumber(item[MONEY_SHEET_COLUMNS.INCOME]),
        expenses: formatDecimalNumber(item[MONEY_SHEET_COLUMNS.EXPENSES]),
        "financial-result": formatDecimalNumber(item[MONEY_SHEET_COLUMNS.FINANCIAL_RESULT]),
      };
      return fieldMap[selectedSorting] ?? 0;
    }, direction);
  }, [money, selectedQuarter, selectedSorting, selectedOrder, direction]);

  if (loading) {
    return <Loading />;
  }

  if (hasError) {
    return <DataErrorView errorInfo={errorInfo} onRetry={retry} />;
  }

  return (
    <>
      <Navbar showSortingFilters={true} />
      <Cards
        tableData={companiesInSheet}
        money={filteredMoney}
        activeSort={selectedSorting}
        selectedYear={selectedYear}
        selectedQuarter={selectedQuarter}
        showChart={false}
        heading={t("nav.registry")}
      />
    </>
  );
}

export default Registry;
