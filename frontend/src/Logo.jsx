import logoDark from "./logo-dark.png"
import logoLight from "./logo-light.png"


// the logo picture, use light for the white version on dark backgrounds
function Logo({ light = false, height = 32 }) {
    return  <img src={light ? logoLight : logoDark} height={height} alt="CashCrumb" />;
}

export default Logo