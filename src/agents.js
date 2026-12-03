export const agents = [
  {
    id: "builder",
    name: "Builder",
    job: "Turn one request into the files to touch, the commands to run, and the check for done.",
  },
  {
    id: "broadcast",
    name: "Broadcast",
    job: "Turn a topic into a live show: open, segments, questions, and close.",
  },
  {
    id: "editor",
    name: "Editor",
    job: "Read a request and list what is missing before anything is shipped.",
  },
];

export function findAgent(id) {
  return agents.find((agent) => agent.id === id) ?? null;
}

export function publicAgent(agent) {
  return { id: agent.id, name: agent.name, job: agent.job };
}
