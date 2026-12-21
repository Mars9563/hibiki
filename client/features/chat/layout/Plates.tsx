// The metal between the grooves. It is separate from the content, so content
// can come and go without moving the surface.
export function Plates() {
  return (
    <>
      <i className="plate metal p-mark" />
      <i className="plate metal p-head" />
      <i className="plate metal p-list" />
      <i className="plate metal p-log" />
      <i className="sink" />
      <i className="shade" />
      <i className="plate metal p-me" />
      <i className="plate metal p-write" />
    </>
  );
}

export function Mark() {
  return (
    <div className="mark" aria-hidden="true">
      Hibiki
    </div>
  );
}
