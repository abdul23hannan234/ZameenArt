const getNotificationCopy = (row) => {
  const data = row?.data || {};
  const type = String(row?.type || '').toLowerCase();
  const status = String(data.status || '').toLowerCase();
  const projectType = data.project_type || data.project || 'project';
  const sender = data.from || data.client_name || data.architect_name ||
    (type.startsWith('request_') || ['accepted', 'declined', 'rejected'].includes(status) ? 'The architect' : 'A client');

  if (type === 'project_request') {
    return {
      title: 'New Project Request',
      body: `${sender} sent you a new ${projectType} project request.`,
    };
  }

  if (type === 'request_accepted' || status === 'accepted') {
    return {
      title: 'Project Request Accepted',
      body: `Your ${projectType} project request was accepted by ${sender}.`,
    };
  }

  if (type === 'request_declined' || status === 'declined' || status === 'rejected') {
    return {
      title: 'Project Request Declined',
      body: `Your ${projectType} project request was declined by ${sender}.`,
    };
  }

  return {
    title: row?.title || 'New notification',
    body: row?.body || '',
  };
};

export default getNotificationCopy;
