type ProductDataFeedbackProps = {
  isError: boolean;
  isMock: boolean;
  isFetching: boolean;
  onUseMock: () => void;
  onUseApi: () => void;
};

const ProductDataFeedback = ({
  isError,
  isMock,
  isFetching,
  onUseApi,
}: ProductDataFeedbackProps) => {
  if (!isError && !isMock) return null;
  return (
    <div
      role={isError ? "alert" : "status"}
      className="mb-4 space-y-3 rounded-lg border border-primary-100 bg-white p-4 text-sm text-neutral-700"
    >
      <p>
        {isError
          ? isMock
            ? "اطلاعات این صفحه فعلاً در دسترس نیست."
            : "اطلاعات این بخش فعلاً در دسترس نیست. لطفاً دوباره تلاش کنید."
          : "این صفحه در حالت پیش‌نمایش است."}
      </p>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={isFetching}
          onClick={onUseApi}
          className="rounded-md border border-primary-300 px-4 py-2 text-primary-700 disabled:opacity-50"
        >
          {isMock ? "تلاش دوباره" : "تلاش دوباره"}
        </button>

      </div>
    </div>
  );
};

export default ProductDataFeedback;
