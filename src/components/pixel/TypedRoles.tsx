import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";

const HOLD = 26; // steps to leave a finished word on screen
const STEP = 70; // ms

/** Types each role out, deletes it, and moves to the next one. */
const TypedRoles = ({ roles }: { roles: string[] }) => {
  const reduceMotion = useReducedMotion();
  const [text, setText] = useState(roles[0]);

  useEffect(() => {
    if (reduceMotion) {
      setText(roles[0]);
      return;
    }
    let word = 0;
    let length = roles[0].length;
    let deleting = true;
    let hold = HOLD;
    const timer = setInterval(() => {
      if (hold > 0) {
        hold -= 1;
        return;
      }
      length += deleting ? -1 : 1;
      setText(roles[word].slice(0, length));
      if (deleting && length === 0) {
        deleting = false;
        word = (word + 1) % roles.length;
        // The next step types the first letter of the new word.
      } else if (!deleting && length === roles[word].length) {
        deleting = true;
        hold = HOLD;
      }
    }, STEP);
    return () => clearInterval(timer);
  }, [roles, reduceMotion]);

  return (
    <>
      <span className="sr-only">{roles.join(", ")}</span>
      <span aria-hidden="true">
        {text}
        <span className="pixel-cursor" />
      </span>
    </>
  );
};

export default TypedRoles;
