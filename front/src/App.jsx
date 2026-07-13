import { useState, useEffect } from "react";
import StockChart from "./StockChart";
import Login from "./pages/Login";
import Register from "./pages/Register";
import PortfolioSelector from "./components/PortfolioSelector";
import AddPortfolioModal from "./components/AddPortfolioModal";


function App() {

  const [token, setToken] = useState(localStorage.getItem("token"));
  const [page, setPage] = useState("login");
  const [portfolios, setPortfolios] = useState([]);
  const [activePortfolio, setActivePortfolio] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [stocks, setStocks] = useState([]);
  const [form, setForm] = useState({
    symbol: "",
    name: "",
    buy_price: "",
    quantity: "",
  });


      useEffect(() => {
    if (!token) return;
    fetch("http://localhost:8000/api/portfolios", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(res => res.json())
      .then(data => {
        setPortfolios(data);
        if (data.length > 0) setActivePortfolio(data[0]);
      });
  }, [token]);

    useEffect(() => {
    if (!activePortfolio) return;
    fetchStocks();
  }, [activePortfolio]);


  function fetchStocks() {
    fetch(`http://localhost:8000/api/stocks?portfolio_id=${activePortfolio.id}`,{headers: { Authorization: `Bearer ${token}` },})
      .then(res => res.json())
      .then(data => setStocks(data));
  }
  function refreshPrices() {
  fetch("http://localhost:8000/api/refresh-prices", { method: "POST",headers: { Authorization: `Bearer ${token}` }, })
    .then(res => res.json())
    .then(() => fetchStocks());
}
  function fetchQuote(symbol) {
  if (!symbol) return;
  fetch(`http://localhost:8000/api/quote/${symbol}`,{headers: { Authorization: `Bearer ${token}`} })
    .then(res => res.json())
    .then(data => {
      const quote = data["Global Quote"];
      if (quote && quote["05. price"]) {
        setForm(f => ({
          ...f,
          buy_price: parseFloat(quote["05. price"]).toFixed(2),
        }));
      }
    });
}
function handleLogin(t) {
    setToken(t);
  }

  function handleLogout() {
    fetch("http://localhost:8000/api/logout", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    }).then(() => {
      localStorage.removeItem("token");
      setToken(null);
      setPortfolios([]);
      setActivePortfolio(null);
      setStocks([]);
    });
  }



  function handlePortfolioCreated(newPortfolio) {
    setPortfolios(prev => [...prev, newPortfolio]);
    setActivePortfolio(newPortfolio);
  }

function handleDelete(id) {
  if (!confirm("Êtes-vous sûr de vouloir supprimer ce stock ?")) return;
  fetch(`http://localhost:8000/api/stocks/${id}`, { method: "DELETE" ,headers: { Authorization: `Bearer ${token}` }})
    .then(() => fetchStocks());
}

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleSubmit(e) {
  e.preventDefault();
  
  if (!form.symbol || !form.name || !form.buy_price || !form.quantity) {
    alert("Veuillez remplir tous les champs avant d'ajouter un stock.");
    return;
  }


    fetch(`http://localhost:8000/api/stocks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" , Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...form, portfolio_id: activePortfolio.id }),
    })
      .then(res => res.json())
      .then(() => {
        fetchStocks();
        setForm({ symbol: "", name: "", buy_price: "", quantity: "" });
      });
  }

  if (!token && page === "login") return <Login onLogin={handleLogin} goToRegister={() => setPage("register")} />;
  if (!token && page === "register") return <Register onLogin={handleLogin} goToLogin={() => setPage("login")} />;


  return (
    <div className="min-h-screen bg-gray-950 text-white p-8">
      <div className="flex justify-between items-center mb-8">

        <h1 className="text-3xl font-bold">
          {activePortfolio ? activePortfolio.name : "Mon Portefeuille"}
        </h1>
        <button onClick={handleLogout} className="bg-gray-700 hover:bg-gray-600 rounded px-4 py-2 text-sm">
          Déconnexion
        </button>
    </div>
      <PortfolioSelector
        portfolios={portfolios}
        activePortfolio={activePortfolio}
        onSelect={setActivePortfolio}
        onAddClick={() => setShowModal(true)}
      />

      {showModal && (
        <AddPortfolioModal
          token={token}
          onClose={() => setShowModal(false)}
          onCreated={handlePortfolioCreated}
        />
      )}
      {activePortfolio ? (
        <>
        
        <form onSubmit={handleSubmit} className="flex gap-4 mb-8">
       <input
  name="symbol"
  value={form.symbol}
  onChange={handleChange}
  onBlur={e => fetchQuote(e.target.value)}
  placeholder="Symbole"
  className="bg-gray-800 rounded px-3 py-2 w-28"
/>

        <input name="name" value={form.name} onChange={handleChange} placeholder="Nom" className="bg-gray-800 rounded px-3 py-2 flex-1" />
        <input name="buy_price" value={form.buy_price} onChange={handleChange} placeholder="Prix" type="number" className="bg-gray-800 rounded px-3 py-2 w-28" />
        <input name="quantity" value={form.quantity} onChange={handleChange} placeholder="Quantité" type="number" className="bg-gray-800 rounded px-3 py-2 w-28" />
        <button type="submit" className="bg-green-500 hover:bg-green-400 rounded px-4 py-2 font-bold">Ajouter</button>
      </form>

      <button onClick={refreshPrices} className="bg-blue-500 hover:bg-blue-400 rounded px-4 py-2 font-bold mb-8">
  Rafraîchir les prix
</button>
 <table className="w-full border-collapse">
        <thead>
          <tr className="text-left text-gray-400 border-b border-gray-800">
            <th className="pb-3">Symbole</th>
            <th className="pb-3">Nom</th>
            <th className="pb-3">Quantité</th>
            <th className="pb-3">Prix d'achat</th>
            <th className="pb-3">Total investi</th>
            <th className="pb-3">Valorisation</th>
            <th className="pb-3">Variation</th>
            <th className="pb-3"></th>
          </tr>
        </thead>
        <tbody>
          {stocks.map(stock => (
            <tr key={stock.id} className="border-b border-gray-800 hover:bg-gray-900">
              <td className="py-4 font-mono font-bold text-green-400">{stock.symbol}</td>
              <td className="py-4">{stock.name}</td>
              <td className="py-4">{stock.quantity}</td>
              <td className="py-4">{stock.buy_price} €</td>
              <td className="py-4">{(stock.buy_price * stock.quantity).toFixed(2)} €</td>
              <td className="py-4">
  {(stock.current_price * stock.quantity).toFixed(2)} €
</td>
<td className={`py-4 font-bold ${
  ((stock.current_price - stock.buy_price) / stock.buy_price * 100) >= 0 
    ? 'text-green-400' 
    : 'text-red-400'
}`}>
  {((stock.current_price - stock.buy_price) / stock.buy_price * 100).toFixed(2)} %
</td>
<td className="py-4">
  <button 
    onClick={() => handleDelete(stock.id)}
    className="bg-red-500 hover:bg-red-400 rounded px-3 py-1 text-sm font-bold"
  >
    Supprimer
  </button>
</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
      {stocks.map(stock => (
  <StockChart key={stock.id} stockId={stock.id} symbol={stock.symbol} />
))}

      </div>



        </>

      ) : (
        <p className="text-gray-500 mt-8">Crée ton premier portefeuille pour commencer.</p>
      )}
    </div>
  );
}


export default App;