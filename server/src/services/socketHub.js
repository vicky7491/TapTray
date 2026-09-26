let io;

export function setSocketServer(socketServer) {
  io = socketServer;
}

export function emitBusinessEvent(businessId, event, payload) {
  io?.to(`business:${businessId}`).emit(event, payload);
}

export function emitCustomerOrderEvent(publicId, event, payload) {
  io?.to(`order:${publicId}`).emit(event, payload);
}
