// The CLI exits synchronously. Its IPC channel closes with it, leaving only
// outstanding requests to finish, each with the CLI's capture timeout.
process.on('message', ({ url, body }) => {
  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    signal: AbortSignal.timeout(1500),
  }).catch(() => {});
});
