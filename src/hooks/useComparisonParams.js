import { useCallback, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { getDefaultComparisonYears } from "../utils/yearComparison";
import { buildComparisonQuery, withQuery } from "../utils/url";
import { useUrlParams } from "./useUrlParams";

export function useComparisonParams(availableYears = [], allMoney = {}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { selectedCurrency } = useUrlParams([], []);

  const defaults = useMemo(
    () => getDefaultComparisonYears(availableYears, allMoney),
    [availableYears, allMoney],
  );

  const resolved = useMemo(() => {
    if (!availableYears.length) {
      return { baseYear: "", compareYear: "", selectedCurrency };
    }

    const params = new URLSearchParams(location.search);
    const baseParam = params.get("base");
    const compareParam = params.get("compare");

    let baseYear = availableYears.includes(baseParam)
      ? baseParam
      : defaults.baseYear;
    let compareYear = availableYears.includes(compareParam)
      ? compareParam
      : defaults.compareYear;

    if (!availableYears.includes(baseYear)) baseYear = availableYears[0];
    if (!availableYears.includes(compareYear)) compareYear = availableYears[0];

    if (baseYear === compareYear) {
      const alternative = availableYears.find((year) => year !== baseYear);
      if (alternative) compareYear = alternative;
    }

    return { baseYear, compareYear, selectedCurrency };
  }, [availableYears, defaults, location.search, selectedCurrency]);

  const setYears = useCallback(
    (baseYear, compareYear) => {
      const query = buildComparisonQuery(
        baseYear,
        compareYear,
        location.search,
        defaults,
      );
      const path = withQuery(location.pathname, query);
      navigate(path, { replace: true, preventScrollReset: true });
    },
    [location.pathname, location.search, navigate, defaults],
  );

  return { ...resolved, setYears };
}
