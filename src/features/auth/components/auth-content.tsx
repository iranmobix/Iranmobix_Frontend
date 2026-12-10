import AuthFlow from "./auth-flow";

export default function AuthContent() {
  return <section aria-label="ورود به حساب کاربری" className="w-full">
    <div className="mx-auto w-full max-w-[300px]"><AuthFlow /></div>
  </section>;
}
