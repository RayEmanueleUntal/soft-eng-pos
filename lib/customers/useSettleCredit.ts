"use client";

// State and data flow for the settle-credit page (customers/settle/[id]).
// Loads the customer, checks overdue status, and records a payment.

import { useCallback, useEffect, useRef, useState } from "react";
import {
  collectCustomerPayment,
  getCustomerById,
  getCustomerOverdueStatus,
} from "./customer-api";
import type {
  Customer,
  CustomerOverdueStatus,
  SettlementPaymentMethod,
} from "./types";
import { formatPeso, getErrorMessage } from "@/lib/utils";

const toCents = (value: number) => Math.round(value * 100);
const fromCents = (cents: number) => cents / 100;

export function useSettleCredit(customerId: number | null) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [overdueStatus, setOverdueStatus] =
    useState<CustomerOverdueStatus | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);
  const [statusError, setStatusError] = useState("");

  const [paymentMethod, setPaymentMethod] =
    useState<SettlementPaymentMethod>("CASH");
  const [amountTendered, setAmountTendered] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [paidNotice, setPaidNotice] = useState<string | null>(null);

  const requestId = useRef(0);

  const wholesale = customer?.wholesale ?? null;
  const outstandingBalance = wholesale?.outstanding_balance ?? 0;
  const creditLimit = wholesale?.credit_limit ?? 0;
  const availableCredit = Math.max(0, creditLimit - outstandingBalance);

  // Load the customer profile.
  useEffect(() => {
    if (customerId === null || Number.isNaN(customerId)) {
      setLoading(false);
      setLoadError("Invalid customer link.");
      return;
    }

    const current = ++requestId.current;
    setLoading(true);
    setLoadError(null);

    getCustomerById(customerId)
      .then((data) => {
        if (current !== requestId.current) return;
        setCustomer(data);
      })
      .catch((err) => {
        if (current !== requestId.current) return;
        setLoadError(
          getErrorMessage(err, "Failed to load customer profile."),
        );
      })
      .finally(() => {
        if (current === requestId.current) setLoading(false);
      });
  }, [customerId]);

  const fetchStatus = useCallback(async () => {
    if (!customer?.wholesale || customerId === null) {
      setOverdueStatus(null);
      setStatusError("");
      setIsLoadingStatus(false);
      return;
    }

    setIsLoadingStatus(true);
    setStatusError("");

    try {
      const status = await getCustomerOverdueStatus(customerId);
      setOverdueStatus(status);
    } catch (err) {
      setStatusError(getErrorMessage(err, "Failed to load overdue status."));
    } finally {
      setIsLoadingStatus(false);
    }
  }, [customer?.wholesale, customerId]);

  // Reset the form and fetch overdue status once the customer loads.
  useEffect(() => {
    if (!customer) return;
    setPaymentMethod("CASH");
    setAmountTendered(
      outstandingBalance > 0 ? outstandingBalance.toFixed(2) : "",
    );
    setReferenceNumber("");
    setNotes("");
    setSubmitError("");
    setPaidNotice(null);
    setOverdueStatus(null);
    void fetchStatus();
  }, [customer?.id]);

  const tenderedAmount =
    amountTendered.trim() === "" ? NaN : Number(amountTendered);
  const hasTendered = Number.isFinite(tenderedAmount) && tenderedAmount > 0;

  const tenderedCents = hasTendered ? toCents(tenderedAmount) : 0;
  const balanceCents = toCents(outstandingBalance);
  const acceptedCents = hasTendered
    ? Math.min(tenderedCents, balanceCents)
    : 0;
  const changeCents = hasTendered
    ? Math.max(0, tenderedCents - balanceCents)
    : 0;
  const newBalanceCents = Math.max(0, balanceCents - acceptedCents);

  const acceptedAmount = fromCents(acceptedCents);
  const changeAmount = fromCents(changeCents);
  const newBalanceAmount = fromCents(newBalanceCents);
  const isGcash = paymentMethod === "GCASH";
  const isReferenceValid = !isGcash || referenceNumber.trim().length > 0;

  const canSubmit = Boolean(
    wholesale &&
      outstandingBalance > 0 &&
      hasTendered &&
      acceptedCents > 0 &&
      isReferenceValid &&
      !isLoadingStatus &&
      !isSubmitting,
  );

  const handleSubmit = async () => {
    if (!canSubmit || customerId === null) return;

    setIsSubmitting(true);
    setSubmitError("");

    try {
      const payment = await collectCustomerPayment(customerId, {
        amount_paid: acceptedAmount,
        payment_method: paymentMethod,
        ...(isGcash ? { reference_number: referenceNumber.trim() } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });

      setCustomer((prev) =>
        prev?.wholesale
          ? {
              ...prev,
              wholesale: {
                ...prev.wholesale,
                outstanding_balance: payment.new_balance,
              },
            }
          : prev,
      );
      setPaidNotice(
        `Payment of ${formatPeso(acceptedAmount)} recorded. New balance: ${formatPeso(payment.new_balance)}.`,
      );
      setAmountTendered("");
      setReferenceNumber("");
      setNotes("");
      await fetchStatus();
    } catch (err) {
      setSubmitError(getErrorMessage(err, "Failed to record payment."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    customer,
    loading,
    loadError,
    wholesale,
    outstandingBalance,
    creditLimit,
    availableCredit,
    overdueStatus,
    isLoadingStatus,
    statusError,
    retryStatus: fetchStatus,
    paymentMethod,
    setPaymentMethod,
    amountTendered,
    setAmountTendered,
    referenceNumber,
    setReferenceNumber,
    notes,
    setNotes,
    isSubmitting,
    submitError,
    paidNotice,
    dismissPaidNotice: () => setPaidNotice(null),
    acceptedAmount,
    changeAmount,
    newBalanceAmount,
    hasTendered,
    isGcash,
    isReferenceValid,
    canSubmit,
    handleSubmit,
  };
}
