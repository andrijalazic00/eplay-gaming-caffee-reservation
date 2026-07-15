import { Link } from "react-router-dom"
export default function NoMatch()
{
    return (
        < div className="flex flex-col items-center m-20">
        <h1 className=" text-blue-700 text-6xl font-semibold"> 404 Not Found</h1>
        <Link to="/" className=" text-cyan-200  hover:text-blue-800 h-10 font-semibold">Return to Home Page</Link>
        </div>
    )
}