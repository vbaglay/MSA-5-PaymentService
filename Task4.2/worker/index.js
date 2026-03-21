const { ZBClient } = require('zeebe-node');

// #region agent log
fetch('http://127.0.0.1:7905/ingest/4701854c-d237-4cc7-a729-b10bd0d0500b', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': '214f58' },
  body: JSON.stringify({
    sessionId: '214f58',
    location: 'worker/index.js:bootstrap',
    message: 'after zeebe-node require',
    data: { hypothesisId: 'A', gateway: process.env.ZEEBE_ADDRESS || 'zeebe:26500' },
    timestamp: Date.now(),
    runId: process.env.DEBUG_RUN_ID || 'verify'
  })
}).catch(() => {});
// #endregion

const gatewayAddress = process.env.ZEEBE_ADDRESS || 'zeebe:26500';
const zbc = new ZBClient(gatewayAddress, { useTLS: false });

function logJob(job, extra = {}) {
  const base = {
    taskType: job?.type,
    processInstanceKey: job?.processInstanceKey,
    elementId: job?.elementId,
    paymentId: job?.variables?.paymentId,
    amount: job?.variables?.amount
  };
  console.log(JSON.stringify({ ts: new Date().toISOString(), ...base, ...extra }));
}

function decisionFrom(job) {
  return (
    job.variables?.fraudDecision ||
    process.env.FRAUD_DECISION ||
    'allow'
  );
}

zbc.createWorker({
  taskType: 'reserve_funds',
  taskHandler: async (job) => {
    logJob(job, { step: 'reserve_funds' });
    return job.complete({
      reserved: true,
      reserveId: `r-${job.processInstanceKey}`
    });
  }
});

zbc.createWorker({
  taskType: 'fraud_check',
  taskHandler: async (job) => {
    const fraudDecision = decisionFrom(job);
    logJob(job, { step: 'fraud_check', fraudDecision });
    return job.complete({ fraudDecision });
  }
});

zbc.createWorker({
  taskType: 'capture_funds',
  taskHandler: async (job) => {
    logJob(job, { step: 'capture_funds' });
    return job.complete({
      captured: true,
      captureId: `c-${job.processInstanceKey}`
    });
  }
});

zbc.createWorker({
  taskType: 'transfer_to_merchant',
  taskHandler: async (job) => {
    logJob(job, { step: 'transfer_to_merchant' });
    return job.complete({
      transferred: true,
      transferId: `t-${job.processInstanceKey}`
    });
  }
});

zbc.createWorker({
  taskType: 'release_funds',
  taskHandler: async (job) => {
    logJob(job, { step: 'release_funds' });
    return job.complete({ released: true });
  }
});

zbc.createWorker({
  taskType: 'notify_success',
  taskHandler: async (job) => {
    logJob(job, { step: 'notify_success' });
    return job.complete({ notified: 'success' });
  }
});

zbc.createWorker({
  taskType: 'notify_failure',
  taskHandler: async (job) => {
    logJob(job, { step: 'notify_failure' });
    return job.complete({ notified: 'failure' });
  }
});

zbc.createWorker({
  taskType: 'notify_security',
  taskHandler: async (job) => {
    logJob(job, { step: 'notify_security' });
    return job.complete({ notified: 'security' });
  }
});

zbc.createWorker({
  taskType: 'audit_log',
  taskHandler: async (job) => {
    logJob(job, { step: 'audit_log' });
    return job.complete({ auditLogged: true });
  }
});

process.on('SIGINT', async () => {
  console.log('Shutting down...');
  try {
    await zbc.close();
  } finally {
    process.exit(0);
  }
});

console.log(`Worker started. ZEEBE_ADDRESS=${gatewayAddress}`);

