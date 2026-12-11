import mongoose from 'mongoose';

/**
 * Connects to MongoDB using the provided URI.
 * Throws on connection failure so the caller can exit cleanly.
 */
export async function connectDB(uri) {
  mongoose.set('strictQuery', true);
  const connection = await mongoose.connect(uri);
  console.info(`MongoDB connected: ${connection.connection.host}/${connection.connection.name}`);
  return connection;
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
