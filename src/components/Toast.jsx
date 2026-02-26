export default function Toast({ show, message }) {
  return (
    <div id="toast" className={show ? 'show' : ''}>
      {message}
    </div>
  );
}
