const Status = ({ error }) => (
  <div className="panel status" role={error ? 'alert' : 'status'}>
    {error
      ? 'This data could not be loaded. Check your connection, then refresh the page.'
      : 'Loading…'}
  </div>
);

export default Status;
