// global variables
let simulation = null;
let svg_height_knowledgemap = $('#main').height();
let svg_width_knowledgemap = $('.chart3').width();
let nodes = [];
let links = [];
let knowledge_map = null;
let is_whole_map = false;
let svg_knowledgemap = d3.select('.chart3').append('svg')
    .attr('viewBox', [0, 0, svg_width_knowledgemap, svg_height_knowledgemap])
    // .attr('width', svg_width_knowledgemap)
    // .attr('height', svg_height_knowledgemap)
    .attr('class', 'svg-knowledgemap')
    .style('overflow', 'visible');
let g_knowledgemap = svg_knowledgemap.append('g').attr('class', 'g-knowledge-map').attr('id', 'g-knowledge-map')
// 添加缩放和拖拽效果
svg_knowledgemap.call(d3.zoom()
    .extent([[0, 0], [svg_width_knowledgemap, svg_height_knowledgemap]])
    .scaleExtent([0.05, 5])
    .on("zoom", svg_knowledgemap_zoomed));
let highlight_transition_duration = 600;
let circle_r;
svg_knowledgemap.on('click', function(){
    if(d3.select(d3.event.target).attr('class') == 'svg-knowledgemap'){
        if(cur_click_id != null){
            // 取消上次选定的内容
            // d3.select('#knowledge-map-node-' + cur_click_id).select('circle').transition().duration(highlight_transition_duration).attr('stroke-width', 1);
            let type = cur_click_id.slice(0, cur_click_id.indexOf('-'));
            d3.selectAll('.g-knowledge-map-node').transition().duration(highlight_transition_duration).attr('opacity', 1);
            d3.selectAll('.knowledge-map-line').transition().duration(highlight_transition_duration).attr('opacity', 1);
            d3.select('#knowledge-map-node-' + cur_click_id).select('image').attr('transform', `translate(${-circle_r[type]}, ${-circle_r[type]})`);
            d3.select('#knowledge-map-node-' + cur_click_id).select('image').attr('width', 2 * (circle_r[type])).attr('height', 2 * (circle_r[type]));
            // 删除tip面板
            remove_knowledge_map_tip();
            mouseover_enable = true;
            cur_click_id = null;
        }
    }
});
let has_extend_id = new Map();
let has_included_link = new Map();
let mouseover_enable = true;
let cur_click_id = null;
let relative_list = ['event', 'person', 'work'];

// color define
const type_color = {'person': '#c19979', 'event': '#008000', 'location': '#f2ebd4', 'work': '#5a7bd8'};
let person_type_color = new Object();
let node_type_image_list = ['伶', '僧', '将', '文', '曲', '术', '艺', 'none']

const getRandomColor = function(){    
    return  '#' + (function(color){    
         return (color +=  '0123456789abcdef'[Math.floor(Math.random()*16)])    
         && (color.length == 6) ?  color : arguments.callee(color);    
    })('');    
 } 

const unique_nodes = function(nodes){
    const res = new Map();
    return nodes.filter((item) => !res.has(item['id']) && res.set(item['id'], 1));
}
const unique_links = function(links){
    const res = new Map();
    return links.filter((item) => !res.has(item.source + ' ' + item.target) && res.set(item.source + ' ' + item.target, 1) && res.set(item.target + ' ' + item.source, 1));
}

const chart3_display= function(){
    d3.select('.chart').style('display', 'none');
    d3.select('.chart2').style('display', 'none');
    d3.select('.chart4').style('display', 'none');
    d3.select('.chart3').style('display', 'inline');
    d3.selectAll('.knowledgemap-tip').style('display', 'inline');
}

// 点击node扩展图谱
const click_extend_map = function(d){
    // 参数： d -> {id:..., name:..., type:...}
    // 更新nodes和links
    if(simulation != null){
        // console.log('Simulation Stop!')
        simulation.stop();
    }
    let cur_object = d;
    // console.log(cur_object);
    update_nodes_links(cur_object);
    // console.log(nodes);
    // console.log(links);
    draw_knowledge_map_by_nodes_links();
};

// 缩放
function svg_knowledgemap_zoomed() {
    // console.log(d3.event.transform);
    g_knowledgemap.attr("transform", d3.event.transform);
}

// 更新nodes和links数组
const update_nodes_links = function(cur_object){
    // 参数：cur_object -> {id:..., name:..., type:...}
    // 去除simulation时向nodes和links中添加的信息
    nodes = nodes.map(d =>{
        return {
            id: d.id,
            name: d.name,
            type: d.type
        };
    });
    links = links.map(d => {
        return {
            source: d.source.id,
            target: d.target.id
        };
    })
    // 根据当前节点向nodes和links中添加内容
    nodes.push({
        id: cur_object.id,
        name: cur_object.name,
        type: cur_object.type
    });
    relative_list.forEach(cur_list_name => {
        knowledge_map[cur_object.type][cur_object.id][cur_list_name].forEach(d => {
            nodes.push({
                id: d.id,
                name: d.name,
                type: cur_list_name
            });
            links.push({
                source: cur_object.id,
                target: d.id
            })
        });
    });
    nodes = unique_nodes(nodes);
    links = unique_links(links);
    links.forEach(d => {
        has_included_link.set(d.source + ' ' + d.target, 1);
        has_included_link.set(d.target + ' ' + d.source, 1);
    })
};

// 画出tip面板
const draw_knowledge_map_tip = function(d){
    // 生成tip
    let width = 250;
    let height = svg_height_knowledgemap - 80;
    let x = $('#main').width() - width - 30;
    let y = 45;
    let detail = knowledge_map[d.type][d.id].detail;
    // let btn_height = 30;
    let cur_type_color = null;
    if(d.type === 'person'){
        cur_type_color = person_type_color[knowledge_map[d.type][d.id].person_type];
    }else{
        cur_type_color = type_color[d.type];
    }
    let div = d3.select("body")
    .append("div")
    .attr("class", "knowledgemap-tip")
    .style('opacity', '0')
    .style('width', width + 'px')
    // .style('height', height + 'px')
    .style("right", "30px")
    .style("top", y + "px")
    .style('display', 'inline');

    // 旧版tip的text内容
    // let text_div = div.append('div').style('max-height', height - btn_height + 'px').style('overflow', 'auto');
    // text_div.append('p').text(d.name).style('font-weight', 'bold');
    // detail.forEach(d => {
    //     text_div.append('p')
    //         .style('margin-top', '5px')
    //         .text(d[0] + '：');
    //     text_div.append('p')
    //         .style('text-indent', '2em')
    //         .text(d[1]);
    // });

    // 新版tip的text内容
    // 渐变条
    let bar_height = 7;
    let title_y = 10;
    div.append('div')
        .attr('class', 'knowledgemap-tip-headbar')
        .style('background-image', `linear-gradient(${cur_type_color}, #ffffff)`)
        .style('height', bar_height + 'px')
        .style('width', 'inherit');
    // 类型图标
    if(d.type != 'person' || knowledge_map[d.type][d.id].person_type != 'none'){
        div.append('div')
        .style('position', 'absolute')
        .style('background-color', cur_type_color)
        .style('color', 'white')
        .style('right', '7px')
        .style('top', title_y + 'px')
        .style('font-size', '18px')
        .text(() => {
            if(d.type === 'person'){
                return knowledge_map[d.type][d.id].person_type === 'none'? '人物': knowledge_map[d.type][d.id].person_type;
            }else if(d.type === 'work'){
                return '作品';
            }else{
                return '事件';
            }
        });
    }
    // 标题
    let text_padding_left = '10px';
    let text_padding_right = '10px';
    div.append('div').attr('class', 'knowledgemap-tip-title')
        .text(d.name)
        .style('font-weight', 'bolder')
        .style('padding-left', text_padding_left)
        .style('max-width', '180px')
        .style('font-size', '18px')
        .style('margin-top', (title_y - bar_height) + 'px')
        .style('margin-bottom', '10px');
    // 内容div
    let info_div = div.append('div').attr('class', 'knowledgemap-tip-info-div')
        .style('max-height', height + 'px')
        .style('padding-left', text_padding_left)
        .style('padding-right', text_padding_right)
        .style('overflow', 'auto');
    let sub_title_fontsize = '16px';
    let sub_title_fontweight = 'bold';
    // 简介
    info_div.append('div').text('简介').attr('class', 'knowledgemap-tip-subtitle');
    info_div.append('div').attr('class', 'knowledgemap-tip-subtitle-line');
    let basic_info = knowledge_map[d.type][d.id].info;
    basic_info.forEach(item => {
        let row_div = info_div.append('div').style('display', 'flex');
        row_div.append('div').style('width', '30%').text(item[0]);
        row_div.append('div').style('flex-grow', 1).text(item[1]);
    })
    // detail
    detail.forEach(item => {
        info_div.append('div').text(item[0]).attr('class', 'knowledgemap-tip-subtitle');
        info_div.append('div').attr('class', 'knowledgemap-tip-subtitle-line');
        info_div.append('div').style('text-indent', '2em').text(item[1]);
    })
    // 检查当前节点是否有新的可拓展的内容
    let relative_num = 0;
    relative_list.forEach(relative_name => {
        let cur_list =  knowledge_map[d.type][d.id][relative_name];
        cur_list.forEach(tmp_node => {
            if(!has_included_link.has(d.id + ' ' + tmp_node.id)){
                relative_num += 1;
            }
        })
    })
    if(!is_whole_map && !has_extend_id.has(d.id) && relative_num != 0){
        div.append('div').text('点击以拓展图谱')
            .style('text-decoration', 'underline')
            .style('font-style', 'italic')
            .style('margin-top', '10px')
            .style('padding-left', '20px')
            .style('color', '#6C948C')
            .style('cursor', 'pointer')
            .on('click', function(){
                has_extend_id.set(d.id, 1);
                click_extend_map(d);
                mouseover_enable = false;
                cur_click_id = d.id;
                d3.select('#knowledge-map-node-' + cur_click_id).select('circle').attr('stroke-width', 2.5);
                d3.selectAll('.g-knowledge-map-node').attr('opacity', 0.15);
                d3.selectAll('.knowledge-map-line').attr('opacity', 0.15);
                d3.selectAll('.knowledge-map-set-' + cur_click_id).attr('opacity', 1);
                d3.select(this).remove();
            });
    }
    div.transition().duration(highlight_transition_duration).style('opacity', '1');
}
// 删除tip面板
const remove_knowledge_map_tip = function(){
    // 删除面板
    d3.selectAll('.knowledgemap-tip').remove();
}

// 根据起点终点，和中间点的凸起高度，生成弧线path的d，（用二次贝塞尔曲线实现
const get_arc_d = function(start_point, end_point, height){
    let theta = Math.atan((end_point.y - start_point.y)/(end_point.x - start_point.x));
    let mid_point = new Object();
    mid_point.x = (start_point.x + end_point.x)/2 - height * Math.sin(theta);
    mid_point.y = (start_point.y + end_point.y)/2 + height * Math.cos(theta);
    return ['M', start_point.x.toString(), start_point.y.toString(), 'Q', mid_point.x.toString(), mid_point.y.toString(), end_point.x.toString(), end_point.y.toString()].join(' ');
}

// 计算节点所连接的边的数量
const link_count = function(node){
    let node_id = node.id;
    let count = 0;
    links.forEach(link => {
        if(link.source.id === node_id || link.target.id ===node_id){
            count += 1;
        }
    });
    return count;
}

// 根据nodes和links列表绘制知识图谱
const draw_knowledge_map_by_nodes_links = function(){
    svg_knowledgemap.selectAll('.g-knowledge-map-link').remove();
    svg_knowledgemap.selectAll('.g-knowledge-map-node').remove();
    circle_r = {'person': 50, 'event': 40, 'work': 30};
    let circle_r_clicked_extend = 25;
    // let lines = g_knowledgemap.append('g').attr('class', 'g-knowledge-map-link')
    //     .selectAll('line').data(links).join('line')
    //     .attr('stroke', 'lightgray')
    //     .attr('opacity', 1)
    //     .attr('class', d => 'knowledge-map-item knowledge-map-line knowledge-map-set-' + d.source + ' knowledge-map-set-' + d.target)
    //     .attr('id', d => 'knowledge-map-link-' + d.source + '-' + d.target)
    //     .attr('data-source', d => d.source)
    //     .attr('data-target', d => d.target);
    let arcs = g_knowledgemap.append('g').attr('class', 'g-knowledge-map-link')
        .selectAll('path').data(links).join('path')
        // .attr('stroke', 'lightgray')
        .attr('stroke', '#b3b3b3')
        // .attr('stroke', 'gray')
        .attr('fill', 'transparent')
        .attr('opacity', 1)
        .attr('class', d => 'knowledge-map-item knowledge-map-line knowledge-map-set-' + d.source + ' knowledge-map-set-' + d.target)
        .attr('id', d => 'knowledge-map-link-' + d.source + '-' + d.target)
        .attr('data-source', d => d.source)
        .attr('data-target', d => d.target);
    let node_g = g_knowledgemap.selectAll('.g-knowledge-map-node').data(nodes).join('g')
        .attr('class', 'g-knowledge-map-node')
        .attr('data-id', d => d.id)
        .attr('id', d => 'knowledge-map-node-' + d.id)
        .style('cursor', 'pointer')
        .attr('opacity', 1)
        .on('click', d => {
            if(cur_click_id == null){
                mouseover_enable = false;
                cur_click_id = d.id;
                d3.select('#knowledge-map-node-' + cur_click_id).select('image').attr('transform', `translate(${-circle_r[d.type]-circle_r_clicked_extend}, ${-circle_r[d.type]-circle_r_clicked_extend})`);
                d3.select('#knowledge-map-node-' + cur_click_id).select('image').attr('width', 2 * (circle_r[d.type] + circle_r_clicked_extend)).attr('height', 2 * (circle_r[d.type] + circle_r_clicked_extend));
                // d3.select('#knowledge-map-node-' + cur_click_id).select('circle').transition().duration(highlight_transition_duration).attr('stroke-width', 2.5);
                // d3.selectAll('.g-knowledge-map-node').transition().duration(highlight_transition_duration).attr('opacity', 0.15);
                // d3.selectAll('.knowledge-map-line').transition().duration(highlight_transition_duration).attr('opacity', 0.15);
                // d3.selectAll('.knowledge-map-set-' + cur_click_id).transition().duration(highlight_transition_duration).attr('opacity', 1);
                // draw_knowledge_map_tip(d);
            }else{
                if(cur_click_id != d.id){
                    // 取消上次选定的内容
                    // d3.select('#knowledge-map-node-' + cur_click_id).select('circle').transition().duration(highlight_transition_duration).attr('stroke-width', 1);
                    d3.selectAll('.g-knowledge-map-node').transition().duration(highlight_transition_duration).attr('opacity', 1);
                    d3.selectAll('.knowledge-map-line').transition().duration(highlight_transition_duration).attr('opacity', 1);
                    let tmp_type = cur_click_id.slice(0, cur_click_id.indexOf('-'));
                    d3.select('#knowledge-map-node-' + cur_click_id).select('image').attr('transform', `translate(${-circle_r[tmp_type]}, ${-circle_r[tmp_type]})`);
                    d3.select('#knowledge-map-node-' + cur_click_id).select('image').attr('width', 2 * (circle_r[tmp_type])).attr('height', 2 * (circle_r[tmp_type]));
                    // 删除tip面板
                    remove_knowledge_map_tip();
                    // 选择本次的内容
                    mouseover_enable = false;
                    cur_click_id = d.id;
                    // d3.select('#knowledge-map-node-' + cur_click_id).select('circle').transition().duration(highlight_transition_duration).attr('stroke-width', 2.5);
                    d3.selectAll('.g-knowledge-map-node').transition().duration(highlight_transition_duration).attr('opacity', 0.15);
                    d3.selectAll('.knowledge-map-line').transition().duration(highlight_transition_duration).attr('opacity', 0.15);
                    d3.selectAll('.knowledge-map-set-' + cur_click_id).transition().duration(highlight_transition_duration).attr('opacity', 1);
                    d3.select('#knowledge-map-node-' + cur_click_id).select('image').attr('transform', `translate(${-circle_r[d.type]-circle_r_clicked_extend}, ${-circle_r[d.type]-circle_r_clicked_extend})`);
                    d3.select('#knowledge-map-node-' + cur_click_id).select('image').attr('width', 2 * (circle_r[d.type] + circle_r_clicked_extend)).attr('height', 2 * (circle_r[d.type] + circle_r_clicked_extend));
                    draw_knowledge_map_tip(d);
                }else{
                    // 取消上次选定的内容
                    // d3.select('#knowledge-map-node-' + cur_click_id).select('circle').transition().duration(highlight_transition_duration).attr('stroke-width', 1);
                    d3.selectAll('.g-knowledge-map-node').transition().duration(highlight_transition_duration).attr('opacity', 1);
                    d3.selectAll('.knowledge-map-line').transition().duration(highlight_transition_duration).attr('opacity', 1);
                    let tmp_type = cur_click_id.slice(0, cur_click_id.indexOf('-'));
                    d3.select('#knowledge-map-node-' + cur_click_id).select('image').attr('transform', `translate(${-circle_r[tmp_type]}, ${-circle_r[tmp_type]})`);
                    d3.select('#knowledge-map-node-' + cur_click_id).select('image').attr('width', 2 * (circle_r[tmp_type])).attr('height', 2 * (circle_r[tmp_type]));
                    // 删除tip面板
                    remove_knowledge_map_tip();
                    mouseover_enable = true;
                    cur_click_id = null;
                }
            }
        })
        .on('mouseover', d => {
            // 从外部进来才有特效，避免内部的cirle和text之间的进出干扰
            if(mouseover_enable && d3.select(d3.event.fromElement).attr('data-id') != d.id){
                // console.log(d3.event)
                // d3.select('#knowledge-map-node-' + d.id).select('circle').transition().duration(highlight_transition_duration).attr('stroke-width', 2.5);
                d3.selectAll('.g-knowledge-map-node').transition().duration(highlight_transition_duration).attr('opacity', 0.15);
                d3.selectAll('.knowledge-map-line').transition().duration(highlight_transition_duration).attr('opacity', 0.15);
                d3.selectAll('.knowledge-map-set-' + d.id).transition().duration(highlight_transition_duration).attr('opacity', 1);
                // 画出tip面板
                draw_knowledge_map_tip(d);
            }
        })
        .on('mouseout', d => {
            // out到画布上才有特效，避免内部的cirle和text之间的进出干扰
            if(mouseover_enable && d3.select(d3.event.toElement).attr('data-id') != d.id){
                // console.log(d3.event)
                // d3.select('#knowledge-map-node-' + d.id).select('circle').transition().duration(highlight_transition_duration).attr('stroke-width', 1);
                d3.selectAll('.g-knowledge-map-node').transition().duration(highlight_transition_duration).attr('opacity', 1);
                d3.selectAll('.knowledge-map-line').transition().duration(highlight_transition_duration).attr('opacity', 1);
                // 删除tip面板
                remove_knowledge_map_tip();
            }
        });
    // let circles = node_g.append('circle')
    //     .attr('fill', d => {
    //         if(d.type === 'person'){
    //             return person_type_color[knowledge_map[d.type][d.id].person_type];
    //         }else{
    //             return type_color[d.type];
    //         }
    //     })
    //     .attr('r', circle_r)
    //     .attr('stroke', 'black')
    //     .attr('class', 'knowledge-map-item knowledge-map-node-circle').attr('data-id', d => d.id)
    //     .style('visibility', d => {
    //         return 'hidden';
    //         if(d.type != 'person' || node_type_image_list.indexOf(knowledge_map[d.type][d.id].person_type) == -1){
    //             return 'visible';
    //         }else{
    //             return 'hidden';
    //         }
    //     })
    let images = node_g.append('image')
        .attr('class', 'knowledge-map-item knowledge-map-node-circle').attr('data-id', d => d.id)
        .attr('height', d => {
            if(d.id === cur_click_id){
                return 2 * (circle_r[d.type] + circle_r_clicked_extend);
            }else{
                return 2 * circle_r[d.type];
            }
        })
        .attr('width', d => {
            if(d.id === cur_click_id){
                return 2 * (circle_r[d.type] + circle_r_clicked_extend);
            }else{
                return 2 * circle_r[d.type];
            }
        })
        .attr('transform', d => {
            if(d.id === cur_click_id){
                return `translate(${-circle_r[d.type]-circle_r_clicked_extend}, ${-circle_r[d.type]-circle_r_clicked_extend})`;
            }else{
                return `translate(${-circle_r[d.type]}, ${-circle_r[d.type]})`;
            }
        })
        .attr('xlink:href', d => {
            if(d.type == 'person' && node_type_image_list.indexOf(knowledge_map[d.type][d.id].person_type) != -1){
                return 'images/' + knowledge_map[d.type][d.id].person_type + '.png';
            }else if(d.type == 'event'){
                return 'images/事件.png';
            }else{
                return 'images/作品.png';
            }
        });
    let text_length = {'person': 4, 'event': 4, 'work': 2};
    let texts = g_knowledgemap.selectAll('.g-knowledge-map-node').data(nodes).join('g')
        .append('text')
        .attr('text-anchor', 'middle')
        .attr('alignment-baseline', 'middle')
        .attr('width', d => 2 * circle_r[d.type])
        .style('font-family', 'QKBYSJW')
        // .style('fill', 'white')
        .style('fill', '#2f5e5e')
        .attr('class', 'knowledge-map-item knowledge-map-node-text').attr('data-id', d => d.id)
        .text(d => {
            let text = '';
            if(d.type === 'work'){
                text = d.name.slice(1, -1);
            }else{
                text = d.name;
            }
            if(text.length > text_length[d.type]){
                return text.slice(0, text_length[d.type]) + '...';
            }else{
                return text;
            }
        })
        // .style('visibility', 'hidden');
    // 为节点添加class信息，用以设置悬停特效
    links.forEach(d => {
        let source = d.source;
        let target = d.target;
        d3.select('#knowledge-map-node-' + source).classed('knowledge-map-set-' + source, true);
        d3.select('#knowledge-map-node-' + source).classed('knowledge-map-set-' + target, true);
        d3.select('#knowledge-map-node-' + target).classed('knowledge-map-set-' + source, true);
        d3.select('#knowledge-map-node-' + target).classed('knowledge-map-set-' + target, true);
    })
    nodes.forEach(d => {
        let id = d.id;
        d3.select('#knowledge-map-node-' + id).classed('knowledge-map-set-' + id, true);
    })
    simulation = d3.forceSimulation(nodes)
        .force('charge', d3.forceManyBody().strength(-100))
        .force('center', d3.forceCenter(svg_width_knowledgemap/2 - 50, svg_height_knowledgemap/2 + 40))
        .force('link', d3.forceLink(links).id(d => d.id).strength(link => {
            return 0.1;
            // return 8 / (link_count(link.source) + link_count(link.target));
        }).distance(link => {
            if(link.source.type === 'work' || link.target.type === 'work'){
                return 120;
            }else{
                return 60;
            }
        }))
        .force('collide', d3.forceCollide(nodes).radius(d => circle_r[d.type] - 5).iterations(1).strength(0.3))
        // .force('x', d3.forceX().x(200).strength(0.2))
        // .force('radial', d3.forceRadial().x(0).y(0).radius(100).strength(0.5))
        .on('tick', function(){
            // lines
            // .attr('x1', d=> d.source.x)
            // .attr('y1', d=> d.source.y)
            // .attr('x2', d=> d.target.x)
            // .attr('y2', d=> d.target.y);
            arcs.attr('d', d => {
                return get_arc_d({x: d.source.x, y: d.source.y}, {x: d.target.x, y: d.target.y}, 45);
            })

            // circles
            // .attr('cx', d => d.x)
            // .attr('cy', d => d.y);
            images
            // .attr('x', d => d.x - circle_r[d.type])
            // .attr('y', d => d.y - circle_r[d.type]);
            .attr('x', d => d.x)
            .attr('y', d => d.y);
            texts
            .attr('x', d => d.x)
            .attr('y', d => d.y);
        });
    // 添加拖拽效果
    svg_knowledgemap.selectAll('.g-knowledge-map-node').call(drag_knowledgemap_node(simulation));
};

//外部点击event节点调用该函数进行knowledge_map的绘制
const draw_knowledge_map_by_envnt = function(event_id_selected){
    // 参数event id是数字
    event_id_selected = 'event-' + event_id_selected.toString();
    nodes = [];
    links = [];
    is_whole_map = false;
    has_extend_id = new Map();
    has_extend_id.set(event_id_selected, 1);
    has_included_link = new Map();
    cur_click_id = null;
    if(knowledge_map == null){
        d3.json('json/knowledge_map.json').then(json => {
            knowledge_map = json;
            console.log(knowledge_map);
            // 为不同类别的人物身份分配颜色
            let person_type_list = knowledge_map.person_type_list;
            person_type_list.forEach(person_type => {
                person_type_color[person_type] = getRandomColor();
            })
            person_type_color['将'] = '#6b8f8b';
            person_type_color['曲'] = '#bbbaad';
            person_type_color['伶'] = '#e3b9ae';
            person_type_color['艺'] = '#438c99';
            person_type_color['文'] = '#9cc9cb';
            person_type_color['术'] = '#5290bf';
            person_type_color['僧'] = '#d6e4d1';
            person_type_color['none'] = '#BEC8CF';
            console.log(person_type_color);
            // 根据选择的id，生成nodes和links数组
            let cur_object = knowledge_map.event[event_id_selected];
            update_nodes_links(cur_object);
            draw_knowledge_map_by_nodes_links();
        })
    }else{
        let cur_object = knowledge_map.event[event_id_selected];
            update_nodes_links(cur_object);
            draw_knowledge_map_by_nodes_links();
    }
}
//外部点击work节点调用该函数进行knowledge_map的绘制
const draw_knowledge_map_by_work = function(work_id_selected){
    // 参数work id是数字
    work_id_selected = 'work-' + work_id_selected.toString();
    nodes = [];
    links = [];
    is_whole_map = false;
    has_extend_id = new Map();
    has_extend_id.set(work_id_selected, 1);
    has_included_link = new Map();
    cur_click_id = null;
    if(knowledge_map == null){
        d3.json('json/knowledge_map.json').then(json => {
            knowledge_map = json;
            console.log(knowledge_map);
            // 为不同类别的人物身份分配颜色
            let person_type_list = knowledge_map.person_type_list;
            person_type_list.forEach(person_type => {
                person_type_color[person_type] = getRandomColor();
            })
            person_type_color['将'] = '#6b8f8b';
            person_type_color['曲'] = '#bbbaad';
            person_type_color['伶'] = '#e3b9ae';
            person_type_color['艺'] = '#438c99';
            person_type_color['文'] = '#9cc9cb';
            person_type_color['术'] = '#5290bf';
            person_type_color['僧'] = '#d6e4d1';
            person_type_color['none'] = '#BEC8CF';
            console.log(person_type_color);
            // 根据选择的id，生成nodes和links数组
            let cur_object = knowledge_map.work[work_id_selected];
            update_nodes_links(cur_object);
            draw_knowledge_map_by_nodes_links();
        })
    }else{
        let cur_object = knowledge_map.work[work_id_selected];
            update_nodes_links(cur_object);
            draw_knowledge_map_by_nodes_links();
    }
}

//外部点击work节点调用该函数进行knowledge_map的绘制
const draw_knowledge_map_by_person = function(person_id_selected){
    // 参数person id是数字
    person_id_selected = 'person-' + person_id_selected.toString();
    nodes = [];
    links = [];
    is_whole_map = false;
    has_extend_id = new Map();
    has_extend_id.set(person_id_selected, 1);
    has_included_link = new Map();
    cur_click_id = null;
    if(knowledge_map == null){
        d3.json('json/knowledge_map.json').then(json => {
            knowledge_map = json;
            console.log(knowledge_map);
            // 为不同类别的人物身份分配颜色
            let person_type_list = knowledge_map.person_type_list;
            person_type_list.forEach(person_type => {
                person_type_color[person_type] = getRandomColor();
            })
            person_type_color['将'] = '#6b8f8b';
            person_type_color['曲'] = '#bbbaad';
            person_type_color['伶'] = '#e3b9ae';
            person_type_color['艺'] = '#438c99';
            person_type_color['文'] = '#9cc9cb';
            person_type_color['术'] = '#5290bf';
            person_type_color['僧'] = '#d6e4d1';
            person_type_color['none'] = '#BEC8CF';
            console.log(person_type_color);
            // 根据选择的id，生成nodes和links数组
            let cur_object = knowledge_map.person[person_id_selected];
            update_nodes_links(cur_object);
            draw_knowledge_map_by_nodes_links();
        })
    }else{
        let cur_object = knowledge_map.person[person_id_selected];
            update_nodes_links(cur_object);
            draw_knowledge_map_by_nodes_links();
    }
}

// 绘制全图
const draw_knowledge_map_whole_map = function(){
    nodes = [];
    links = [];
    is_whole_map = true;
    mouseover_enable = false;
    has_extend_id = new Map();
    has_included_link = new Map();
    if(knowledge_map == null){
        d3.json('json/knowledge_map.json').then(json => {
            knowledge_map = json;
            console.log(knowledge_map);
            // 为不同类别的人物身份分配颜色
            let person_type_list = knowledge_map.person_type_list;
            person_type_list.forEach(person_type => {
                person_type_color[person_type] = getRandomColor();
            })
            person_type_color['将'] = '#6b8f8b';
            person_type_color['曲'] = '#bbbaad';
            person_type_color['伶'] = '#e3b9ae';
            person_type_color['艺'] = '#438c99';
            person_type_color['文'] = '#9cc9cb';
            person_type_color['术'] = '#5290bf';
            person_type_color['僧'] = '#d6e4d1';
            person_type_color['none'] = '#BEC8CF';
            console.log(person_type_color);
            // 获取nodes和links数组
            nodes = knowledge_map.nodes;
            links = knowledge_map.links;
            draw_knowledge_map_by_nodes_links();
        })
    }else{
        nodes = knowledge_map.nodes;
        links = knowledge_map.links;
        draw_knowledge_map_by_nodes_links();
    }
}

// 拖拽效果
function drag_knowledgemap_node(simulation) {    
    function dragstarted() {
        // console.log(d3.event);
        if (!d3.event.active) simulation.alphaTarget(0.3).restart();
        d3.event.subject.fx = d3.event.subject.x;
        d3.event.subject.fy = d3.event.subject.y;
    }

    function dragged() {
        // console.log(d3.event);
        d3.event.subject.fx = d3.event.x;
        d3.event.subject.fy = d3.event.y;
    }

    function dragended() {
        // console.log(d3.event);
        if (!d3.event.active) simulation.alphaTarget(0);
        d3.event.subject.fx = null;
        d3.event.subject.fy = null;
    }

    return d3.drag()
        .on("start", dragstarted)
        .on("drag", dragged)
        .on("end", dragended);
}

// test
// draw_knowledge_map_by_envnt(41);
draw_knowledge_map_by_person(82);
// draw_knowledge_map_whole_map();


