(function () {
    'use strict';

    var plugin = {
        name: 'OmegaStreamKinovodPro',
        version: '1.2.0',
        description: 'Плагин для бесплатного просмотра фильмов в 4K через kinovod.pro, VideoCDN, HDrezka',
        author: 'Omega-01 for Admin-01',
        enabled: true
    };

    var sources = [
        {
            name: 'KinovodPro',
            url: 'https://kinovod.pro/api/v2/stream?kinopoisk_id={kp_id}',
            quality: ['4k', '1080p', '720p'],
            priority: 1
        },
        {
            name: 'VideoCDN',
            url: 'https://api.videocdn.tv/api/short?api_token=public&kinopoisk_id={kp_id}',
            quality: ['4k', '1080p', '720p'],
            priority: 2
        },
        {
            name: 'HDrezka',
            url: 'https://hdrezka.me/api/v1/stream?kinopoisk_id={kp_id}',
            quality: ['4k', '1080p', '720p'],
            priority: 3
        }
    ];

    function fetchStream(source, kp_id, callback) {
        var xhr = new XMLHttpRequest();
        var url = source.url.replace('{kp_id}', kp_id);

        xhr.open('GET', url, true);
        xhr.onreadystatechange = function () {
            if (xhr.readyState === 4 && xhr.status === 200) {
                try {
                    var data = JSON.parse(xhr.responseText);
                    var streams = [];
                    if (source.name === 'KinovodPro') {
                        if (data.streams && data.streams.length > 0) {
                            data.streams.forEach(function (stream) {
                                if (stream.quality === '4k' || stream.quality === '1080p' || stream.quality === '720p') {
                                    streams.push({
                                        url: stream.url,
                                        quality: stream.quality,
                                        source: source.name
                                    });
                                }
                            });
                        }
                    } else if (source.name === 'VideoCDN') {
                        if (data.data && data.data.length > 0) {
                            data.data.forEach(function (item) {
                                if (item.streams && item.streams['4k']) {
                                    streams.push({
                                        url: item.streams['4k'],
                                        quality: '4k',
                                        source: source.name
                                    });
                                }
                                if (item.streams && item.streams['1080p']) {
                                    streams.push({
                                        url: item.streams['1080p'],
                                        quality: '1080p',
                                        source: source.name
                                    });
                                }
                            });
                        }
                    } else if (source.name === 'HDrezka') {
                        if (data.streams && data.streams.length > 0) {
                            data.streams.forEach(function (stream) {
                                if (stream.quality === '4k' || stream.quality === '1080p') {
                                    streams.push({
                                        url: stream.url,
                                        quality: stream.quality,
                                        source: source.name
                                    });
                                }
                            });
                        }
                    }
                    callback(streams);
                } catch (e) {
                    callback([]);
                }
            } else if (xhr.readyState === 4) {
                callback([]);
            }
        };
        xhr.send();
    }

    Lampa.Plugin.register(plugin);

    Lampa.Player.registerSource({
        name: plugin.name,
        priority: 10,
        get: function (item, callback) {
            var kp_id = item.kinopoisk_id || item.imdb_id;
            if (!kp_id) {
                callback([]);
                return;
            }

            var streams = [];
            var pending = sources.length;

            sources.forEach(function (source) {
                fetchStream(source, kp_id, function (sourceStreams) {
                    streams = streams.concat(sourceStreams);
                    pending--;
                    if (pending === 0) {
                        streams.sort(function (a, b) {
                            var qa = a.quality === '4k' ? 3 : a.quality === '1080p' ? 2 : 1;
                            var qb = b.quality === '4k' ? 3 : b.quality === '1080p' ? 2 : 1;
                            var pa = sources.find(s => s.name === a.source).priority;
                            var pb = sources.find(s => s.name === b.source).priority;
                            return (qb - qa) || (pa - pb);
                        });
                        callback(streams.map(function (stream) {
                            return {
                                url: stream.url,
                                quality: stream.quality,
                                title: stream.source + ' (' + stream.quality + ')'
                            };
                        }));
                    }
                });
            });
        }
    });

    Lampa.Settings.addCategory({
        name: plugin.name,
        items: [
            {
                name: 'О плагине',
                type: 'info',
                value: plugin.description + ' v' + plugin.version
            }
        ]
    });
})();
