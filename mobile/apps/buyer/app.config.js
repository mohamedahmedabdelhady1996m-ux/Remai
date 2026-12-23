// app.json holds the settings. The clickable preview is served from a folder of its own.
module.exports = ({ config }) => (process.env.DEMO_BASE ? { ...config, experiments: { ...config.experiments, baseUrl: process.env.DEMO_BASE } } : config);
