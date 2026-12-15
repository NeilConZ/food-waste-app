import { CircleAlert, CircleCheck, Clock, Info, Snowflake, TriangleAlert } from "lucide-react";

const icons = {
    alert: <CircleAlert size={14} />,
    warning: <TriangleAlert size={14} />,
    clock: <Clock size={14} />,
    info: <Info size={14} />,
    check: <CircleCheck size={14} />,
    snowflake: <Snowflake size={14} />,
};

// the coloured date tag on food, with its icon like the design: warning for today, clock for days left
function StatusTag({ status }) {
    return <span className={`stock-tag ${status.tagClass}`} data-tip={status.tip}>{icons[status.icon]} {status.text}</span>;
}

export default StatusTag;
