import { useEffect, useMemo, useState } from "react";
import { getApiError, http } from "../api/http.js";

export function useBusinesses() {
  const [businesses, setBusinesses] = useState([]);
  const [businessId, setBusinessIdState] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    http.get("/businesses").then(({ data }) => {
      if (!active) return;
      const list = data.data.businesses;
      setBusinesses(list);
      const savedId = sessionStorage.getItem("taptray-business-id");
      const id = list.some((item) => item.id === savedId) ? savedId : list[0]?.id || "";
      setBusinessIdState(id);
      if (id) sessionStorage.setItem("taptray-business-id", id);
    }).catch((reason) => {
      if (active) setError(getApiError(reason));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const setBusinessId = (id) => {
    setBusinessIdState(id);
    if (id) sessionStorage.setItem("taptray-business-id", id);
  };
  const business = useMemo(() => businesses.find((item) => item.id === businessId) || null, [businesses, businessId]);
  return { businesses, business, businessId, setBusinessId, loading, error, setBusinesses };
}
