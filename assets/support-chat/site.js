// The question box on clearedfortakeoff.com.au: its words and colours. The box itself is widget.js.
import { mountSupportChat } from "./widget.js";

mountSupportChat({
  title: "Ask the Academy",
  email: "info@wildheartspublishing.com.au",
  greeting: "Hello. Ask me about the AI course, the Ratings, Kids and Teens, prices or refunds.",
  starters: ["How much is the course?", "Can I try it free?", "Is there a course for kids?", "Do I need to be good with technology?"],
  font: 'system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif',
  colours: {
    button: "#1B3A5B", onButton: "#FFFFFF", buttonBorder: "2px solid #C8862B", panel: "#FFFFFF", bar: "#12283F", onBar: "#FFFFFF", text: "#12283F", soft: "#4A6076",
    line: "#D5DFE9", bubble: "#F1F6FB", field: "#FFFFFF", chip: "#8298AE", link: "#1B5A94", focus: "#C8862B",
  },
});
