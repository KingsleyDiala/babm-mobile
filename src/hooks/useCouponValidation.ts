/**
 * useCouponValidation Hook
 * Manages coupon validation state for the payment flow
 */

import { useCallback, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { validateCoupon, type CouponData } from "@/api/coupon.api";
import { getErrorMessage } from "@/api/client";

interface UseCouponValidationOptions {
  studentId: string | null;
  purchaseAmount?: number;
}

interface UseCouponValidationReturn {
  /** Validated coupon data (null if none applied) */
  couponData: CouponData | null;
  /** Current coupon code input */
  couponCode: string;
  /** Set coupon code input */
  setCouponCode: (code: string) => void;
  /** Whether validation is in progress */
  isValidating: boolean;
  /** Error message from last validation attempt */
  error: string | null;
  /** Validate the current coupon code */
  validate: () => void;
  /** Remove the applied coupon */
  removeCoupon: () => void;
  /** Reset all state */
  reset: () => void;
}

export function useCouponValidation({
  studentId,
  purchaseAmount,
}: UseCouponValidationOptions): UseCouponValidationReturn {
  const [couponCode, setCouponCode] = useState("");
  const [couponData, setCouponData] = useState<CouponData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: validateCoupon,
    onSuccess: (data) => {
      if (data) {
        setCouponData(data);
        setError(null);
      }
    },
    onError: (err) => {
      const message = getErrorMessage(err);
      setError(message);
      setCouponData(null);
    },
  });

  const validate = useCallback(() => {
    if (!studentId || !couponCode.trim()) return;

    setError(null);
    mutation.mutate({
      code: couponCode.trim(),
      student_id: studentId,
      purchase_amount: purchaseAmount,
    });
  }, [studentId, couponCode, purchaseAmount, mutation]);

  const removeCoupon = useCallback(() => {
    setCouponData(null);
    setCouponCode("");
    setError(null);
  }, []);

  const reset = useCallback(() => {
    setCouponData(null);
    setCouponCode("");
    setError(null);
    mutation.reset();
  }, [mutation]);

  return {
    couponData,
    couponCode,
    setCouponCode,
    isValidating: mutation.isPending,
    error,
    validate,
    removeCoupon,
    reset,
  };
}
