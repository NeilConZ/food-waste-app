import logoDark from "./logo-dark.png"
import logoLight from "./logo-light.png"


function Logo({ light = false, height = 32 }) {
    return  <img src={light ? logoLight : logoDark} height={height} alt="CashCrumb" />;
}

export default Logo