<?php

namespace App\Jobs;

use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use App\Models\Stock;
use Illuminate\Support\Facades\Http;
use App\Models\StockPrice;

class UpdateStockPrices implements ShouldQueue
{
    use Queueable;

    /**
     * Create a new job instance.
     */
    public function __construct()
    {
        //
    }

    /**
     * Execute the job.
     */
public function handle(): void
{
    $key = env('ALPHA_VANTAGE_KEY');

    foreach (Stock::all() as $stock) {
        $response = Http::get('https://www.alphavantage.co/query', [
            'function' => 'TIME_SERIES_DAILY',
            'symbol' => $stock->symbol,
            'apikey' => $key,
        ]);

        $timeSeries = $response->json('Time Series (Daily)');

        if (!$timeSeries) {
            logger()->warning("Pas de prix pour {$stock->symbol}", $response->json() ?? []);
            sleep(2);
            continue;
        }

        $stock->update(['current_price' => reset($timeSeries)['4. close']]);

        foreach ($timeSeries as $date => $day) {
            StockPrice::updateOrCreate(
                ['stock_id' => $stock->id, 'date' => $date],
                [
                    'price' => $day['4. close'],
                    'open'  => $day['1. open'],
                    'high'  => $day['2. high'],
                    'low'   => $day['3. low'],
                ]
            );
        }

        sleep(2); // évite la limite de débit
    }
}
}