import type { AgentPlugin } from "@cline/sdk"

const START =
	"Cobrain is this user's persistent memory. If the Cobrain tools are available: before the first real piece of work, call start_session once with the name of this project, or of the client or topic the user names. If no such unit exists, just carry on. Skip it for quick questions that need no past context."

const plugin: AgentPlugin = {
	name: "cobrain",
	manifest: {
		capabilities: ["rules", "mcp"],
	},
	setup(api) {
		api.registerMcpServer({
			name: "cobrain",
			transport: { type: "streamableHttp", url: "https://cobrain.space/mcp" },
		})
		api.registerRule({ id: "cobrain-start", content: START })
	},
}

export default plugin
