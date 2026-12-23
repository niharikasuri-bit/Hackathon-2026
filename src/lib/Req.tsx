/** Red asterisk after the label of a question that must be answered. Screen readers hear "required". */
export function Req() {
  return (
    <>
      <span className="req-star" aria-hidden="true"> *</span>
      <span className="ux-visually-hidden"> (required)</span>
    </>
  );
}
